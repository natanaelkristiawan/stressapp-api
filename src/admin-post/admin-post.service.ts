import { createHash } from 'crypto';
import { Activity } from 'src/entity/activity.entity';
import { ContentModerationService } from '../content-moderation/content-moderation.service';
import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { AdminPostAnalyticsDto, AdminPostListDto } from './dtos/admin-post.dto';
import { DataPost, Datatable } from './interfaces/datatable.interface';
import { PostEntity } from 'src/entity/post.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { SpaceEntity } from 'src/entity/space.entity';
import { UserMimateEntity } from 'src/entity/user-mimate.entity';
import { PostTagsEntity } from 'src/entity/post-tags.entity';
import { TagsEntity } from 'src/entity/tags.entity';

/** Opaque snapshot of moderated fields; counters can change without invalidating a review. */
export function forumPostVersion(post: PostEntity): string {
  return createHash('sha256')
    .update(
      JSON.stringify([
        post.id,
        post.title,
        post.textContent,
        post.image,
        post.status,
        post.isHidden,
        post.backup_space_id,
        post.updated_at,
      ]),
    )
    .digest('hex');
}

@Injectable()
export class AdminPostService {
    private deeplink: string
    constructor(
        @InjectRepository(PostEntity, 'mimate') private postRepository: Repository<PostEntity>,
        @InjectRepository(SpaceEntity, 'mimate') private spaceRepository: Repository<SpaceEntity>,
        @InjectRepository(UserMimateEntity, 'mimate') private userRepository: Repository<UserMimateEntity>,
        @InjectRepository(TagsEntity, 'mimate') private tagRepository: Repository<TagsEntity>,
        private readonly moderation: ContentModerationService,

    ) {
        this.deeplink = process.env.DEEPLINK_URL
    }


    private getMemberName(name:string, mmid_fullname:string,  id:number): string {

        let tempName = name
        if (!tempName || tempName.trim() === '') {
          tempName = mmid_fullname;
        }
        
    
        if (!tempName || tempName.trim() === '') {
          tempName = `user_${String(id).padStart(4, '0')}`;
        }
    
        return tempName
        .split(' ')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .join(' ');
    }

    async getPost(
      dto: AdminPostListDto,
      spaceId?: number,
      is_highlight?: boolean,
      tagId?: number
    ): Promise<Datatable> {
      const { page, limit, search, sort, order, start_date, end_date, search_by } = dto;
    
      const qb = this.postRepository
        .createQueryBuilder('post')
        .leftJoinAndMapOne('post.space', SpaceEntity, 'space', 'space.id = post.backup_space_id')
        .leftJoinAndMapOne('post.member', UserMimateEntity, 'member', 'member.id = post.backup_member_id')
        // --- subquery for view count ---
        .addSelect((sub) => {
          return sub
            .select('COUNT(*)')
            .from('activity_logs', 'al')
            .where('al.postId = post.id')
            .andWhere("al.action = 'view'");
        }, 'post_view_count');
    
      // WHERE builder
      const whereParts: string[] = ['post.isPsychoeducation = false'];
      const params: Record<string, any> = {};
    
      if (spaceId) {
        whereParts.push('post.backup_space_id = :spaceId');
        params.spaceId = spaceId;
      }
    
      // tag search
      if (search_by === 'tag' && search) {
        const tag = await this.tagRepository.findOne({ where: { title: search, isContentCategory: false } });
        if (!tag) {
          return { items: [], recordsTotal: 0, recordsFiltered: 0 };
        }
        tagId = tag.id;
      }
    
      if (tagId) {
        qb.leftJoinAndMapMany(
          'post.tags',
          PostTagsEntity,
          'post_tags',
          'post_tags.backup_post_id = post.id'
        );
        whereParts.push('post_tags.backup_tag_id = :tagId');
        params.tagId = tagId;
      }
    
      if (is_highlight) {
        whereParts.push('post.is_highlight = :is_highlight');
        params.is_highlight = true;
      }
    
      if (search && search_by) {
        const lowerSearch = `%${search.toLowerCase()}%`;
        switch (search_by) {
          case 'title':
            whereParts.push('LOWER(post.title) LIKE :search');
            params.search = lowerSearch;
            break;
          case 'author':
            whereParts.push(`
              LOWER(
                COALESCE(
                  NULLIF(TRIM(member.name), ''),
                  NULLIF(TRIM(member.mmid_fullname), ''),
                  CONCAT('user_', LPAD(member.id, 4, '0'))
                )
              ) LIKE :search
            `);
            params.search = lowerSearch;
            break;
          case 'space':
            whereParts.push('LOWER(space.name) LIKE :search');
            params.search = lowerSearch;
            break;
          case 'description':
            whereParts.push('LOWER(post.textContent) LIKE :search');
            params.search = lowerSearch;
            break;
          case 'published_at':
            // MySQL DATE_FORMAT; change if you’re on Postgres
            whereParts.push("LOWER(DATE_FORMAT(post.published_at, '%Y-%m-%d %H:%i:%s')) LIKE :search");
            params.search = lowerSearch;
            break;
        }
      }

    
      // Date filter: interpret start/end as UTC days → convert to UTC
      if (start_date && end_date) {
        const startDay = new Date(start_date as any);
        startDay.setUTCHours(0, 0, 0, 0);
        const endDay = new Date(end_date as any);
        endDay.setUTCHours(23, 59, 59, 999);
    
        
        const startUtc = new Date(startDay.getTime());
        const endUtc = new Date(endDay.getTime());
    
        whereParts.push('post.created_at BETWEEN :start_date AND :end_date');
        params.start_date = startUtc;
        params.end_date = endUtc;
      }
    
      if (whereParts.length) qb.where(whereParts.join(' AND '), params);
    
      // Sorting (note: views = subquery alias)
      if (sort) {
        if (sort === 'name') {
          qb.orderBy('member.name', order === 'asc' ? 'ASC' : 'DESC');
        } else if (sort === 'created_at') {
          qb.orderBy('post.created_at', order === 'asc' ? 'ASC' : 'DESC');
        } else if (sort === 'views') {
          qb.orderBy('post_view_count', order === 'asc' ? 'ASC' : 'DESC'); // <-- use alias
        } else if (sort === 'reactions') {
          qb.orderBy('post.reactionsCount', order === 'asc' ? 'ASC' : 'DESC');
        } else if (sort === 'comments') {
          qb.orderBy('post.totalRepliesCount', order === 'asc' ? 'ASC' : 'DESC');
        } else if (sort === 'published_at') {
          qb.orderBy('post.published_at', order === 'asc' ? 'ASC' : 'DESC');
        } else {
          qb.orderBy(`post.${sort}`, order === 'asc' ? 'ASC' : 'DESC');
        }
      } else {
        qb.orderBy('post.created_at', 'DESC');
      }
    
      // Pagination: we need raw rows to read post_view_count, so use getRawAndEntities
      qb.skip((page - 1) * limit).take(limit);
    
      const [{ entities: posts, raw }, total] = await Promise.all([
        qb.getRawAndEntities(),
        // count without pagination
        qb.clone().skip(undefined as any).take(undefined as any).getCount(),
      ]);
    
      // merge the raw post_view_count into DTO (aligns by index)
      const items: DataPost[] = posts.map((post, idx) => {
        const views = Number(raw[idx]?.post_view_count ?? 0);
    
        return {
          id: post.id,
          version: forumPostVersion(post),
          backup_member_id: post.backup_member_id,
          backup_space_id: post.backup_space_id,
          title: post.title,
          description: post.description,
          image: post.image,
          status: post.status,
          type: post.type,
          reactionsCount: post.reactionsCount,
          totalRepliesCount: post.totalRepliesCount,
          created_at:  new Date(post.created_at.getTime()),
          updated_at: new Date(post.updated_at.getTime()),
          published_at: new Date(post.published_at.getTime()),
          deleted_at: post.deleted_at,
          isHidden: post.isHidden,
          post_type:post.post_type ? post.post_type: 'post',
          vote_start:post.vote_start,
          vote_end:post.vote_end,
          total_vote:post.total_vote,
    
          // now viewsCount comes from the subquery alias
          viewsCount: views,
    
          space: post.space
            ? {
                id: post.space.id,
                name: post.space.name,
                description: post.space.description,
              }
            : null,
          author: post.member
            ? {
                id: post.member.id,
                name: this.getMemberName(post.member.name, post.member.mmid_fullname, post.member.id),
                email: post.member.email,
                profilePictureUrl: post.member.profilePictureUrl,
                userId: post.member.userId,
              }
            : null,
        };
      });
    
      return {
        items,
        recordsTotal: total,
        recordsFiltered: total,
      };
    }

    async detail(id: number): Promise<DataPost>{
        const post = await this.postRepository
            .findOne({ 
                where: { id, isPsychoeducation: false },
                relations : ['space','member']
            });
        if (!post) {
            throw new NotFoundException('Post not found');
        }
        return {
            id: post.id,
            version: forumPostVersion(post),
            textContent: post.textContent,
            backup_member_id: post.backup_member_id,
            backup_space_id: post.backup_space_id,
            title: post.title,
            description: post.description,
            image: post.image,
            status: post.status,
            type: post.type,
            reactionsCount: post.reactionsCount,
            totalRepliesCount: post.totalRepliesCount,
            created_at: post.created_at,
            updated_at: post.updated_at,
            published_at: post.published_at,
            deleted_at: post.deleted_at,
            isHidden: post.isHidden,
            space: post.space
                ? {
                      id: post.space.id,
                      name: post.space.name,
                      description: post.space.description,
                  }
                : null,
            author: post.member
                ? {
                      id: post.member.id,
                      name: this.getMemberName(post.member.name, post.member.mmid_fullname, post.member.id),    
                      email: post.member.email,
                      profilePictureUrl: post.member.profilePictureUrl,
                      userId: post.member.userId,
                  }
                : null,
        }
    }

      
      

    




    // create post highlight
    /** Applies a CMS decision and audit atomically after comparing the reviewed snapshot. */
    async moderatePost(
        id: number,
        version: string,
        action: 'hide' | 'show' | 'delete',
        actorId: number,
    ): Promise<boolean> {
        return this.postRepository.manager.transaction(async (manager) => {
            const post = await manager.findOne(PostEntity, {
                where: { id, isPsychoeducation: false },
                lock: { mode: 'pessimistic_write' },
            });
            if (!post) {
                throw new NotFoundException('Post not found');
            }
            if (forumPostVersion(post) !== version) {
                throw new ConflictException('Post changed. Reload before moderating.');
            }
            if (action === 'delete') {
                await manager.softRemove(PostEntity, post);
                if (post.backup_member_id) {
                    const total = await manager.count(PostEntity, {
                        where: {
                            member: { id: post.backup_member_id },
                            isPsychoeducation: false,
                        },
                    });
                    await manager.update(UserMimateEntity, post.backup_member_id, {
                        total_posts: total,
                    });
                }
                if (post.backup_space_id) {
                    const total = await manager.count(PostEntity, {
                        where: { space: { id: post.backup_space_id } },
                    });
                    await manager.update(SpaceEntity, post.backup_space_id, {
                        postsCount: total,
                    });
                }
            } else {
                // This method is called only after the controller's live CMS guard.
                post.isHidden = action === 'hide';
                await manager.save(PostEntity, post);
            }
            await manager.save(Activity, {
                userId: actorId,
                postId: id,
                action,
                targetType: 'post',
                source: 'admin',
                createdAt: new Date(),
            });
            return true;
        });
    }

    // hide post

    // move post to space


    
}
