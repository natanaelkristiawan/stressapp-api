import { CommentEntity } from '../entity/comment.entity';
import { ReactionEntity } from '../entity/reaction.entity';
import { ForumDashboardDto } from './dtos/admin-dashboard.dto';
import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PostEntity } from 'src/entity/post.entity';

@Injectable()
export class AdminDashboardService {
  constructor(
    @InjectRepository(PostEntity, 'mimate')
    private readonly postRepository: Repository<PostEntity>,
  ) {}

  /** Returns forum-only counts and UTC daily activity, with no member content or legacy identity fields. */
  async forumDashboard(range: ForumDashboardDto) {
    const start = new Date(`${range.from}T00:00:00Z`);
    const end = new Date(`${range.to}T00:00:00Z`);
    const days = (end.getTime() - start.getTime()) / 86400000 + 1;
    if (!Number.isInteger(days) || days < 1 || days > 366) {
      throw new BadRequestException('Select a valid range of 1–366 UTC days.');
    }
    end.setUTCDate(end.getUTCDate() + 1);
    const posts = this.postRepository
      .createQueryBuilder('post')
      .innerJoin('post.member', 'member')
      .where('post.isPsychoeducation = :educational', { educational: false })
      .andWhere('post.isHidden = :hidden', { hidden: false })
      .andWhere('post.published_at IS NOT NULL AND post.published_at <= :now', {
        now: new Date(),
      });
    const replies = this.postRepository.manager
      .getRepository(CommentEntity)
      .createQueryBuilder('reply')
      .innerJoin('reply.post', 'post')
      .innerJoin('reply.member', 'member')
      .where('post.isPsychoeducation = :educational', { educational: false })
      .andWhere('post.isHidden = :hidden', { hidden: false })
      .andWhere('post.published_at IS NOT NULL AND post.published_at <= :now', {
        now: new Date(),
      })
      .andWhere('reply.moderationStatus = :approved', { approved: 'approved' });
    const reactions = this.postRepository.manager
      .getRepository(ReactionEntity)
      .createQueryBuilder('reaction')
      .innerJoin('reaction.post', 'post')
      .innerJoin('reaction.member', 'member')
      .where('post.isPsychoeducation = :educational', { educational: false })
      .andWhere('post.isHidden = :hidden', { hidden: false })
      .andWhere('post.published_at IS NOT NULL AND post.published_at <= :now', {
        now: new Date(),
      });
    const sources = [
      { query: posts, date: 'post.published_at' },
      { query: replies, date: 'reply.created_at' },
      { query: reactions, date: 'reaction.created_at' },
    ];
    const grouped = await Promise.all(
      sources.map(({ query, date }) =>
        query
          .andWhere('member.memberAuthEnabled = :enabled', { enabled: true })
          .andWhere(
            'NOT EXISTS (SELECT 1 FROM users staff WHERE staff.backup_member_id = member.id)',
          )
          .andWhere(`${date} >= :start AND ${date} < :end`, { start, end })
          .select(`DATE_FORMAT(${date}, '%Y-%m-%d')`, 'date')
          .addSelect('COUNT(*)', 'count')
          .groupBy(`DATE_FORMAT(${date}, '%Y-%m-%d')`)
          .orderBy('date', 'ASC')
          .getRawMany<{ date: string; count: string }>(),
      ),
    );
    const [postDays, replyDays, reactionDays] = grouped;
    const daily = [];
    for (let offset = 0; offset < days; offset++) {
      const date = new Date(start.getTime() + offset * 86400000)
        .toISOString()
        .slice(0, 10);
      daily.push({
        date,
        posts: Number(postDays.find((row) => row.date === date)?.count ?? 0),
        replies: Number(replyDays.find((row) => row.date === date)?.count ?? 0),
        reactions: Number(
          reactionDays.find((row) => row.date === date)?.count ?? 0,
        ),
      });
    }
    return {
      from: range.from,
      to: range.to,
      dateBasis: 'UTC',
      posts: daily.reduce((total, row) => total + row.posts, 0),
      replies: daily.reduce((total, row) => total + row.replies, 0),
      reactions: daily.reduce((total, row) => total + row.reactions, 0),
      daily,
      generatedAt: new Date().toISOString(),
    };
  }
}
