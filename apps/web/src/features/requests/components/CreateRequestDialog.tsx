import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import {
  createRequestSchema,
  type CreateRequestInput,
  RequestPriority,
  RoleName,
} from '@idesk/shared';
import { Plus } from 'lucide-react';
import { ApiError } from '@/lib/api-client';
import { useCurrentUser } from '@/features/authentication/hooks/useAuth';
import { listRequesterOptions } from '@/features/users/services/users.service';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useCreateRequestMutation } from '../hooks/useRequests';

export function CreateRequestDialog() {
  const [open, setOpen] = useState(false);
  const { data: currentUser } = useCurrentUser();
  const canCreateForOthers =
    currentUser?.role === RoleName.ADMIN ||
    currentUser?.role === RoleName.SUPPORT_AGENT;

  const { data: requesterOptions = [] } = useQuery({
    queryKey: ['users', 'requesters'],
    queryFn: listRequesterOptions,
    enabled: Boolean(open && canCreateForOthers),
  });

  const createMutation = useCreateRequestMutation();

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateRequestInput>({
    resolver: zodResolver(createRequestSchema),
    defaultValues: {
      title: '',
      description: '',
      priority: RequestPriority.MEDIUM,
      createdById: undefined,
    },
  });

  const onSubmit = async (values: CreateRequestInput) => {
    try {
      await createMutation.mutateAsync(values);
      reset();
      setOpen(false);
    } catch {
      // Displayed below
    }
  };

  const apiError =
    createMutation.error instanceof ApiError
      ? createMutation.error.message
      : null;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="h-4 w-4" />
          New Request
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Submit Service Request</DialogTitle>
          <DialogDescription>
            Describe the issue or access request. New requests start as Open.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {apiError && (
            <div
              role="alert"
              className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
            >
              {apiError}
            </div>
          )}

          {canCreateForOthers && (
            <div className="space-y-1.5">
              <Label htmlFor="req-for">Request For</Label>
              <Controller
                name="createdById"
                control={control}
                render={({ field }) => (
                  <Select
                    value={field.value ?? 'SELF'}
                    onValueChange={(val) =>
                      field.onChange(val === 'SELF' ? undefined : val)
                    }
                  >
                    <SelectTrigger id="req-for">
                      <SelectValue placeholder="Myself" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="SELF">
                        Myself ({currentUser?.name})
                      </SelectItem>
                      {requesterOptions
                        .filter((u) => u.id !== currentUser?.id)
                        .map((u) => (
                          <SelectItem key={u.id} value={u.id}>
                            {u.name} ({u.email})
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="req-title">Title</Label>
            <Input
              id="req-title"
              placeholder="e.g., Laptop keyboard keys unresponsive"
              {...register('title')}
            />
            {errors.title && (
              <p className="text-xs text-destructive">{errors.title.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="req-priority">Priority</Label>
            <Controller
              name="priority"
              control={control}
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="req-priority">
                    <SelectValue placeholder="Select priority" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.values(RequestPriority).map((p) => (
                      <SelectItem key={p} value={p}>
                        {p}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {errors.priority && (
              <p className="text-xs text-destructive">
                {errors.priority.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="req-description">Description</Label>
            <Textarea
              id="req-description"
              placeholder="Include device details, error messages, or business justification..."
              {...register('description')}
            />
            {errors.description && (
              <p className="text-xs text-destructive">
                {errors.description.message}
              </p>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || createMutation.isPending}
            >
              {createMutation.isPending ? 'Submitting...' : 'Submit Request'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
