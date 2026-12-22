import { Module } from '@nestjs/common';
import { RequestsModule } from '../requests/requests.module';
import { CommentsController } from './comments.controller';
import { CommentsService } from './comments.service';

@Module({
  imports: [RequestsModule],
  controllers: [CommentsController],
  providers: [CommentsService],
})
export class CommentsModule {}
