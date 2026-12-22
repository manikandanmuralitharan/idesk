import { useEffect, useRef, useState } from 'react';
import type {
  CommentAttachmentItem,
  RequestCommentItem,
} from '@idesk/shared';
import {
  FileText,
  Loader2,
  MessageSquare,
  Paperclip,
  SendHorizontal,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { useAddCommentMutation } from '../hooks/useComments';
import { compressAttachmentIfImage } from '../utils/file-compression';

interface RequestChatThreadProps {
  requestId: string;
  comments: RequestCommentItem[];
  currentUserId?: string;
  isLoading?: boolean;
}

const BLOCKED_CODE_EXTENSIONS = new Set([
  '.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx', '.py', '.rb', '.php',
  '.java', '.c', '.cpp', '.cc', '.h', '.hpp', '.cs', '.go', '.rs',
  '.sh', '.bash', '.zsh', '.ps1', '.bat', '.cmd', '.exe', '.dll',
  '.msi', '.html', '.htm', '.css', '.scss', '.sass', '.less', '.sql',
  '.svg', '.xml', '.json', '.yaml', '.yml', '.vb', '.vbs',
]);

function isCodeFile(file: File): boolean {
  const dotIdx = file.name.lastIndexOf('.');
  if (dotIdx === -1) return false;
  return BLOCKED_CODE_EXTENSIONS.has(file.name.slice(dotIdx).toLowerCase());
}
function formatRoleLower(role: string): string {
  return role.toLowerCase().replace(/_/g, ' ');
}

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

function formatTimeOnly(iso: string): string {
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(iso));
}

function formatDateHeading(iso: string): string {
  const date = new Date(iso);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  if (date.toDateString() === today.toDateString()) return 'Today';
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function RequestChatThread({
  requestId,
  comments,
  currentUserId,
  isLoading = false,
}: RequestChatThreadProps) {
  const [content, setContent] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [lightboxImage, setLightboxImage] =
    useState<CommentAttachmentItem | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const addCommentMutation = useAddCommentMutation(requestId);

  useEffect(() => {
    const urls = files.map((f) =>
      f.type.startsWith('image/') ? URL.createObjectURL(f) : '',
    );
    setPreviewUrls(urls);
    return () => {
      for (const u of urls) {
        if (u) URL.revokeObjectURL(u);
      }
    };
  }, [files]);

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (picked.length === 0) return;

    const allowed = picked.filter((f) => {
      if (isCodeFile(f)) {
        toast.error(`Code files are not allowed: ${f.name}`);
        return false;
      }
      return true;
    });
    if (allowed.length === 0) return;

    const processed = await Promise.all(
      allowed.map((f) => compressAttachmentIfImage(f)),
    );
    setFiles((prev) => [...prev, ...processed].slice(0, 4));
  };

  const removeFile = (idx: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSend = async () => {
    const trimmed = content.trim();
    if (!trimmed && files.length === 0) return;
    if (addCommentMutation.isPending) return;

    await addCommentMutation.mutateAsync({
      content: trimmed,
      files,
    });
    setContent('');
    setFiles([]);
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSend();
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-muted-foreground" />
          <CardTitle>
            Activity Chat{comments.length > 0 ? ` (${comments.length})` : ''}
          </CardTitle>
        </div>
        <span className="text-xs text-muted-foreground">
          Enter to send • Shift+Enter for new line
        </span>
      </CardHeader>

      <CardContent className="p-0">
        <div className="max-h-[460px] overflow-y-auto bg-secondary/20 px-4 py-4 space-y-3">
          {isLoading ? (
            <div className="space-y-4 py-2">
              <div className="flex items-start gap-2.5">
                <Skeleton className="h-8 w-8 rounded-full" />
                <div className="space-y-1.5">
                  <Skeleton className="h-3 w-28" />
                  <Skeleton className="h-12 w-60 rounded-2xl" />
                </div>
              </div>
              <div className="flex justify-end">
                <Skeleton className="h-10 w-48 rounded-2xl" />
              </div>
            </div>
          ) : comments.length === 0 ? (
            <div className="py-10 text-center text-sm text-muted-foreground">
              No messages yet. Start the conversation below or attach a screenshot.
            </div>
          ) : (
            comments.map((msg, idx) => {
              const prev = idx > 0 ? comments[idx - 1] : undefined;
              const showDateDivider =
                !prev ||
                new Date(prev.createdAt).toDateString() !==
                  new Date(msg.createdAt).toDateString();

              const isOwn = msg.author.id === currentUserId;
              const sameSenderAsPrev =
                prev &&
                !showDateDivider &&
                prev.author.id === msg.author.id &&
                new Date(msg.createdAt).getTime() -
                  new Date(prev.createdAt).getTime() <
                  5 * 60 * 1000;

              return (
                <div key={msg.id} className="space-y-2">
                  {showDateDivider && (
                    <div className="flex justify-center py-1">
                      <span className="rounded-full border border-border bg-card px-3 py-0.5 text-[11px] font-medium text-muted-foreground">
                        {formatDateHeading(msg.createdAt)}
                      </span>
                    </div>
                  )}

                  <div
                    className={cn(
                      'flex gap-2.5',
                      isOwn ? 'justify-end' : 'justify-start',
                    )}
                  >
                    {!isOwn && (
                      <div className="w-8 shrink-0">
                        {!sameSenderAsPrev && (
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-200 text-xs font-semibold text-slate-700">
                            {getInitials(msg.author.name)}
                          </div>
                        )}
                      </div>
                    )}

                    <div
                      className={cn(
                        'flex max-w-[78%] flex-col',
                        isOwn ? 'items-end' : 'items-start',
                      )}
                    >
                      {!sameSenderAsPrev && (
                        <div
                          className={cn(
                            'mb-1 flex flex-col',
                            isOwn ? 'items-end' : 'items-start',
                          )}
                        >
                          <span className="text-xs font-semibold text-foreground leading-tight">
                            {isOwn ? 'You' : msg.author.name}
                          </span>
                          <span className="text-[11px] text-muted-foreground leading-tight">
                            {formatRoleLower(msg.author.role)}
                          </span>
                        </div>
                      )}

                      <div
                        className={cn(
                          'rounded-2xl px-3.5 py-2 text-sm shadow-2xs',
                          isOwn
                            ? 'rounded-tr-sm bg-slate-800 text-white'
                            : 'rounded-tl-sm border border-border bg-card text-foreground',
                        )}
                      >
                        {msg.attachments && msg.attachments.length > 0 && (
                          <div className="mb-1.5 space-y-1.5">
                            {msg.attachments.map((att) =>
                              att.mimeType.startsWith('image/') ? (
                                <button
                                  key={att.id}
                                  type="button"
                                  onClick={() => setLightboxImage(att)}
                                  className="block overflow-hidden rounded-lg border border-black/10 focus:outline-none focus:ring-2 focus:ring-ring cursor-pointer"
                                >
                                  <img
                                    src={att.url}
                                    alt={att.fileName}
                                    loading="lazy"
                                    className="max-h-64 max-w-full object-cover"
                                  />
                                </button>
                              ) : (
                                <a
                                  key={att.id}
                                  href={att.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className={cn(
                                    'flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-xs',
                                    isOwn
                                      ? 'border-white/20 bg-white/10 text-white hover:bg-white/20'
                                      : 'border-border bg-secondary/50 text-foreground hover:bg-secondary',
                                  )}
                                >
                                  <FileText className="h-3.5 w-3.5 shrink-0" />
                                  <span className="truncate max-w-[180px]">
                                    {att.fileName}
                                  </span>
                                  <span className="opacity-70">
                                    ({formatFileSize(att.sizeBytes)})
                                  </span>
                                </a>
                              ),
                            )}
                          </div>
                        )}

                        {msg.content && (
                          <p className="whitespace-pre-wrap break-words leading-relaxed">
                            {msg.content}
                          </p>
                        )}

                        <span
                          className={cn(
                            'mt-1 block text-right text-[10px]',
                            isOwn ? 'text-slate-300' : 'text-muted-foreground',
                          )}
                        >
                          {formatTimeOnly(msg.createdAt)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        <div className="border-t border-border bg-card p-3 space-y-2.5">
          {files.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {files.map((file, idx) => (
                <div
                  key={`${file.name}-${idx}`}
                  className="relative flex items-center gap-2 rounded-md border border-border bg-secondary/40 p-1.5 pr-7 text-xs"
                >
                  {previewUrls[idx] ? (
                    <img
                      src={previewUrls[idx]}
                      alt={file.name}
                      className="h-10 w-10 rounded object-cover"
                    />
                  ) : (
                    <FileText className="h-5 w-5 text-muted-foreground" />
                  )}
                  <span className="max-w-[140px] truncate">{file.name}</span>
                  <button
                    type="button"
                    aria-label={`Remove ${file.name}`}
                    onClick={() => removeFile(idx)}
                    className="absolute right-1 top-1 rounded-full p-0.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="flex items-end gap-2">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="hidden"
              onChange={(e) => void handleFilePick(e)}
            />
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Attach file"
              onClick={() => fileInputRef.current?.click()}
              disabled={files.length >= 4 || addCommentMutation.isPending}
            >
              <Paperclip className="h-4 w-4" />
            </Button>

            <Textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Write a message..."
              rows={1}
              className="min-h-[38px] max-h-32 resize-none py-2"
            />

            <Button
              type="button"
              size="icon"
              aria-label="Send message"
              onClick={() => void handleSend()}
              disabled={
                addCommentMutation.isPending ||
                (!content.trim() && files.length === 0)
              }
            >
              {addCommentMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <SendHorizontal className="h-4 w-4" />
              )}
            </Button>
          </div>
        </div>
      </CardContent>

      <Dialog
        open={Boolean(lightboxImage)}
        onOpenChange={(open) => !open && setLightboxImage(null)}
      >
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle className="truncate pr-6">
              {lightboxImage?.fileName}
            </DialogTitle>
          </DialogHeader>
          {lightboxImage && (
            <img
              src={lightboxImage.url}
              alt={lightboxImage.fileName}
              className="max-h-[75vh] w-full rounded-md object-contain"
            />
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}
