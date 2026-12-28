import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { PublishDto } from '@/common/content/content.dto';
import { CachePublic } from '@/common/decorators/cache-public.decorator';
import { Public } from '@/common/decorators/public.decorator';
import { ResponseMessage } from '@/common/decorators/response-message.decorator';
import { ParseObjectIdPipe } from '@/common/pipes/parse-object-id.pipe';

import {
  AdminPostsQueryDto,
  CreatePostDto,
  PublicPostsQueryDto,
  UpdatePostDto,
} from './dto/post.dto';
import { PostsService } from './posts.service';

@ApiTags('posts')
@Controller()
export class PostsController {
  constructor(private readonly posts: PostsService) {}

  @Public()
  @CachePublic()
  @Get('posts')
  listPublic(@Query() q: PublicPostsQueryDto) {
    return this.posts.listPublic(q);
  }

  @Public()
  @CachePublic()
  @Get('posts/:slug')
  detail(@Param('slug') slug: string) {
    return this.posts.detailBySlug(slug);
  }

  @ApiBearerAuth()
  @Get('admin/posts')
  list(@Query() q: AdminPostsQueryDto) {
    return this.posts.listAdmin(q);
  }

  @ApiBearerAuth()
  @Get('admin/posts/:id')
  get(@Param('id', ParseObjectIdPipe) id: string) {
    return this.posts.get(id);
  }

  @ApiBearerAuth()
  @Post('admin/posts')
  @ResponseMessage('Post created')
  create(@Body() dto: CreatePostDto) {
    return this.posts.create(dto);
  }

  @ApiBearerAuth()
  @Patch('admin/posts/:id')
  @ResponseMessage('Post saved')
  update(@Param('id', ParseObjectIdPipe) id: string, @Body() dto: UpdatePostDto) {
    return this.posts.update(id, dto);
  }

  @ApiBearerAuth()
  @Patch('admin/posts/:id/publish')
  publish(@Param('id', ParseObjectIdPipe) id: string, @Body() dto: PublishDto) {
    return this.posts.publish(id, dto.published);
  }

  @ApiBearerAuth()
  @Delete('admin/posts/:id')
  @ResponseMessage('Post deleted')
  remove(@Param('id', ParseObjectIdPipe) id: string) {
    return this.posts.remove(id);
  }
}
