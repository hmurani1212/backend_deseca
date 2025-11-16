import { IPost, post_model } from '../models/post.model';
import mongoose from 'mongoose';

interface ICreatePostData {
  user_id: string;
  content: string;
  platform: 'twitter' | 'facebook' | 'instagram' | 'linkedin';
  scheduled_at: Date;
  status?: 'draft' | 'scheduled' | 'published' | 'failed';
  published_at?: Date;
}

interface IUpdatePostData {
  content?: string;
  platform?: 'twitter' | 'facebook' | 'instagram' | 'linkedin';
  scheduled_at?: Date;
  status?: 'draft' | 'scheduled' | 'published' | 'failed';
}

interface IPostQueryFilters {
  user_id?: string;
  status?: string;
  platform?: string;
  start_date?: Date;
  end_date?: Date;
  search?: string;
}

interface IPaginationOptions {
  page?: number;
  limit?: number;
  sort?: string;
  cursor?: string; // Cursor for cursor-based pagination
  pagination_type?: 'offset' | 'cursor'; // Type of pagination to use
}

class post_service {
  constructor() {
    // console.log('FILE: post.service.ts | constructor | Service initialized');
  }

  async create_post(post_data: ICreatePostData): Promise<IPost> {
    try {
      // console.log('FILE: post.service.ts | create_post | Creating new post');

      // Validate content length
      if (post_data.content.length > 1000) {
        throw new Error('Content exceeds maximum length of 1000 characters');
      }

      const post_doc: any = {
        user_id: new mongoose.Types.ObjectId(post_data.user_id),
        content: post_data.content,
        platform: post_data.platform,
        scheduled_at: post_data.scheduled_at,
        status: post_data.status || 'draft',
      };

      // If status is published, set published_at
      if (post_data.status === 'published') {
        post_doc.published_at = post_data.published_at || post_data.scheduled_at;
      }

      const new_post = new post_model(post_doc);
      await new_post.save();

      // If post is scheduled, schedule it for publication
      if (new_post.status === 'scheduled' && new_post.scheduled_at) {
        const scheduled_posts_service = (await import('../_bg_services/scheduled_posts.service')).default;
        try {
          await scheduled_posts_service.schedule_post_publication(
            new_post._id.toString(),
            new_post.scheduled_at
          );
          // console.log(`FILE: post.service.ts | create_post | Scheduled post ${new_post._id} for publication at ${new_post.scheduled_at}`);
        } catch (scheduleError: any) {
          // console.error(`FILE: post.service.ts | create_post | Error scheduling post ${new_post._id}:`, scheduleError);
          // Don't throw - post is created, just scheduling failed
        }
      }

      return new_post;
    } catch (error: any) {
      // console.error('FILE: post.service.ts | create_post | Error:', error);
      throw error;
    }
  }

  async get_post_by_id(post_id: string, user_id: string, user_role: string): Promise<IPost | null> {
    try {
      // console.log(`FILE: post.service.ts | get_post_by_id | Getting post: ${post_id}`);

      const post = await post_model.findById(post_id).lean() as IPost | null;
      if (!post) {
        return null;
      }

      // Check authorization: user can only access own posts unless admin
      if (user_role !== 'admin' && post.user_id.toString() !== user_id) {
        throw new Error('Unauthorized to access this post');
      }

      return post;
    } catch (error: any) {
      // console.error('FILE: post.service.ts | get_post_by_id | Error:', error);
      throw error;
    }
  }

  async get_posts(
    filters: IPostQueryFilters,
    pagination: IPaginationOptions,
    requesting_user_id: string,
    requesting_user_role: string
  ): Promise<{ 
    posts: IPost[]; 
    total?: number; 
    page?: number; 
    limit: number; 
    total_pages?: number;
    next_cursor?: string;
    has_more?: boolean;
  }> {
    try {
      // console.log('FILE: post.service.ts | get_posts | Getting posts with filters');

      // If not admin, only show own posts
      if (requesting_user_role !== 'admin') {
        filters.user_id = requesting_user_id;
      }

      // Build query
      const query: any = {};

      if (filters.user_id) {
        query.user_id = new mongoose.Types.ObjectId(filters.user_id);
      }

      if (filters.status) {
        query.status = filters.status;
      }

      if (filters.platform) {
        query.platform = filters.platform;
      }

      if (filters.start_date || filters.end_date) {
        query.created_at = {};
        if (filters.start_date) {
          query.created_at.$gte = filters.start_date;
        }
        if (filters.end_date) {
          query.created_at.$lte = filters.end_date;
        }
      }

      if (filters.search) {
        // Sanitize search input to prevent NoSQL injection
        // Escape special regex characters
        const sanitized_search = filters.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        query.content = { $regex: sanitized_search, $options: 'i' };
      }

      const limit = pagination.limit || 20;
      const pagination_type = pagination.pagination_type || (pagination.cursor ? 'cursor' : 'offset');

      // Parse sort string (e.g., "-created_at" or "created_at")
      let sort_obj: any = { created_at: -1 };
      if (pagination.sort) {
        const sort_field = pagination.sort.startsWith('-') 
          ? pagination.sort.substring(1) 
          : pagination.sort;
        const sort_direction = pagination.sort.startsWith('-') ? -1 : 1;
        sort_obj = { [sort_field]: sort_direction };
      }

      // Cursor-based pagination (better performance for large datasets)
      if (pagination_type === 'cursor') {
        // For cursor-based pagination, we need to sort by _id (or the sort field)
        // Default to _id for cursor pagination if no sort specified
        if (!pagination.sort) {
          sort_obj = { _id: -1 }; // Default to descending by _id for cursor pagination
        } else {
          // If custom sort is provided, we still use _id as secondary sort for cursor
          const primary_sort = sort_obj;
          sort_obj = { ...primary_sort, _id: -1 };
        }

        // Add cursor condition if provided
        if (pagination.cursor) {
          try {
            const cursor_id = new mongoose.Types.ObjectId(pagination.cursor);
            // For descending sort, use $lt; for ascending, use $gt
            // Since default is descending, we use $lt
            if (sort_obj._id === -1) {
              query._id = { $lt: cursor_id };
            } else {
              query._id = { $gt: cursor_id };
            }
          } catch (error) {
            // console.error('FILE: post.service.ts | get_posts | Invalid cursor format:', error);
            throw new Error('Invalid cursor format');
          }
        }

        // Fetch one extra to check if there are more results
        // Project only needed fields for better performance
        const posts_query = post_model.find(query)
          .select('_id user_id content platform scheduled_at published_at status metadata created_at updated_at')
          .sort(sort_obj)
          .limit(limit + 1)
          .lean();
        const posts = await posts_query as unknown as IPost[];

        // Check if there are more results
        const has_more = posts.length > limit;
        const actual_posts = has_more ? posts.slice(0, limit) : posts;

        // Get the cursor for the next page (last post's _id)
        const next_cursor = has_more && actual_posts.length > 0 
          ? actual_posts[actual_posts.length - 1]._id.toString() 
          : undefined;

        return {
          posts: actual_posts,
          limit,
          next_cursor,
          has_more,
        };
      } 
      // Offset-based pagination (backward compatibility)
      else {
        const page = pagination.page || 1;
        const skip = (page - 1) * limit;

        // Project only needed fields for better performance
        const [posts, total] = await Promise.all([
          post_model.find(query)
            .select('_id user_id content platform scheduled_at published_at status metadata created_at updated_at')
            .sort(sort_obj)
            .skip(skip)
            .limit(limit)
            .lean(),
          post_model.countDocuments(query),
        ]);

        const total_pages = Math.ceil(total / limit);

        return {
          posts: posts as unknown as IPost[],
          total,
          page,
          limit,
          total_pages,
        };
      }
    } catch (error: any) {
      // console.error('FILE: post.service.ts | get_posts | Error:', error);
      throw error;
    }
  }

  async update_post(
    post_id: string,
    update_data: IUpdatePostData,
    user_id: string,
    user_role: string
  ): Promise<IPost | null> {
    try {
      // console.log(`FILE: post.service.ts | update_post | Updating post: ${post_id}`);

      // Get existing post
      const existing_post = await post_model.findById(post_id).lean() as IPost | null;
      if (!existing_post) {
        throw new Error('Post not found');
      }

      // Check authorization
      if (user_role !== 'admin' && existing_post.user_id.toString() !== user_id) {
        throw new Error('Unauthorized to update this post');
      }

      // Cannot edit published posts
      if (existing_post.status === 'published') {
        throw new Error('Cannot edit published posts');
      }

      // Validate content length if provided
      if (update_data.content && update_data.content.length > 1000) {
        throw new Error('Content exceeds maximum length of 1000 characters');
      }

      // Cancel existing scheduled job if post was scheduled
      if (existing_post.status === 'scheduled') {
        const scheduled_posts_service = (await import('../_bg_services/scheduled_posts.service')).default;
        try {
          await scheduled_posts_service.cancel_scheduled_publication(post_id);
        } catch (cancelError: any) {
          // console.error(`FILE: post.service.ts | update_post | Error cancelling scheduled job for post ${post_id}:`, cancelError);
          // Don't throw - continue with update
        }
      }

      const updated_post = await post_model.findByIdAndUpdate(
        post_id,
        { ...update_data, updated_at: new Date() },
        { new: true, runValidators: true }
      ).lean() as IPost | null;

      // If post is now scheduled, schedule it for publication
      if (updated_post && updated_post.status === 'scheduled' && updated_post.scheduled_at) {
        const scheduled_posts_service = (await import('../_bg_services/scheduled_posts.service')).default;
        try {
          await scheduled_posts_service.schedule_post_publication(
            updated_post._id.toString(),
            updated_post.scheduled_at
          );
          // console.log(`FILE: post.service.ts | update_post | Rescheduled post ${updated_post._id} for publication at ${updated_post.scheduled_at}`);
        } catch (scheduleError: any) {
          // console.error(`FILE: post.service.ts | update_post | Error scheduling post ${updated_post._id}:`, scheduleError);
          // Don't throw - post is updated, just scheduling failed
        }
      }

      return updated_post;
    } catch (error: any) {
      // console.error('FILE: post.service.ts | update_post | Error:', error);
      throw error;
    }
  }

  async delete_post(post_id: string, user_id: string, user_role: string): Promise<boolean> {
    try {
      // console.log(`FILE: post.service.ts | delete_post | Deleting post: ${post_id}`);

      // Get existing post
      const existing_post = await post_model.findById(post_id).lean() as IPost | null;
      if (!existing_post) {
        throw new Error('Post not found');
      }

      // Check authorization
      if (user_role !== 'admin' && existing_post.user_id.toString() !== user_id) {
        throw new Error('Unauthorized to delete this post');
      }

      // Cannot delete published posts
      if (existing_post.status === 'published') {
        throw new Error('Cannot delete published posts');
      }

      // Cancel scheduled job if post is scheduled
      if (existing_post.status === 'scheduled') {
        const scheduled_posts_service = (await import('../_bg_services/scheduled_posts.service')).default;
        try {
          await scheduled_posts_service.cancel_scheduled_publication(post_id);
        } catch (cancelError: any) {
          // console.error(`FILE: post.service.ts | delete_post | Error cancelling scheduled job for post ${post_id}:`, cancelError);
          // Don't throw - continue with deletion
        }
      }

      const result = await post_model.findByIdAndDelete(post_id);
      return result !== null;
    } catch (error: any) {
      // console.error('FILE: post.service.ts | delete_post | Error:', error);
      throw error;
    }
  }

  async get_published_posts_for_user(user_id: string): Promise<IPost[]> {
    try {
      // console.log(`FILE: post.service.ts | get_published_posts_for_user | Getting published posts for user: ${user_id}`);
      return await post_model.find({
        user_id: new mongoose.Types.ObjectId(user_id),
        status: 'published',
      }).lean() as unknown as IPost[];
    } catch (error: any) {
      // console.error('FILE: post.service.ts | get_published_posts_for_user | Error:', error);
      throw error;
    }
  }

  async get_scheduled_posts_to_publish(current_time: Date): Promise<IPost[]> {
    try {
      // console.log('FILE: post.service.ts | get_scheduled_posts_to_publish | Fetching scheduled posts to publish');
      return await post_model.find({
        status: 'scheduled',
        scheduled_at: { $lte: current_time },
      }).lean() as unknown as IPost[];
    } catch (error: any) {
      // console.error('FILE: post.service.ts | get_scheduled_posts_to_publish | Error:', error);
      throw error;
    }
  }

  async get_posts_by_ids(post_ids: string[]): Promise<IPost[]> {
    try {
      // console.log(`FILE: post.service.ts | get_posts_by_ids | Fetching posts by IDs`);
      const object_ids = post_ids.map(id => new mongoose.Types.ObjectId(id));
      return await post_model.find({ _id: { $in: object_ids } }).lean() as unknown as IPost[];
    } catch (error: any) {
      // console.error('FILE: post.service.ts | get_posts_by_ids | Error:', error);
      throw error;
    }
  }
}

export default new post_service();

