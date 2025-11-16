import { Request, Response } from 'express';
import post_service from '../services/post.service';
import eventEmitter from '../_core_app_connectivities/emitter';

class post_controller {
  async create_post(req: Request, res: Response): Promise<void> {
    try {
      // console.log('FILE: post.controller.ts | create_post | Create post request received');

      if (!req.user) {
        res.status(401).json({
          STATUS: 'ERROR',
          ERROR_FILTER: 'USER_END_VIOLATION',
          ERROR_CODE: 'VTAPP-POST001',
          ERROR_DESCRIPTION: 'Authentication required',
        });
        return;
      }

      const { content, platform, scheduled_at, status, published_at } = req.body;

      const new_post = await post_service.create_post({
        user_id: req.user.user_id,
        content,
        platform,
        scheduled_at: new Date(scheduled_at),
        status,
        published_at: published_at ? new Date(published_at) : undefined,
      });

      // Emit event: successful post creation
      eventEmitter.emit('security:post:create', {
        action: 'create',
        status: 'success',
        user_id: req.user.user_id,
        user_info: {
          email: req.user.email,
          role: req.user.role,
        },
        post_id: new_post._id?.toString(),
        post_info: {
          platform,
          status,
          content_length: content?.length || 0,
        },
      }, req);

      res.status(201).json({
        STATUS: 'SUCCESSFUL',
        ERROR_CODE: '',
        ERROR_FILTER: '',
        ERROR_DESCRIPTION: '',
        DB_DATA: new_post,
      });
    } catch (error: any) {
      // console.error('FILE: post.controller.ts | create_post | Error:', error);

      // Emit event: failed post creation
      // eventEmitter.emit('security:post:create', {
      //   action: 'create',
      //   status: 'failure',
      //   user_id: req.user?.user_id || 'unknown',
      //   error_message: error.message,
      // }, req);

      res.status(400).json({
        STATUS: 'ERROR',
        ERROR_FILTER: 'INVALID_REQUEST',
        ERROR_CODE: 'VTAPP-POST002',
        ERROR_DESCRIPTION: error.message || 'Failed to create post',
      });
    }
  }

  async get_posts(req: Request, res: Response): Promise<void> {
    try {
      // console.log('FILE: post.controller.ts | get_posts | Get posts request received');

      if (!req.user) {
        res.status(401).json({
          STATUS: 'ERROR',
          ERROR_FILTER: 'USER_END_VIOLATION',
          ERROR_CODE: 'VTAPP-POST003',
          ERROR_DESCRIPTION: 'Authentication required',
        });
        return;
      }

      const {
        page,
        limit,
        cursor,
        status,
        platform,
        start_date,
        end_date,
        search,
        sort,
        pagination_type,
      } = req.query;

      const filters: any = {};
      if (status) filters.status = status as string;
      if (platform) filters.platform = platform as string;
      if (start_date) filters.start_date = new Date(start_date as string);
      if (end_date) filters.end_date = new Date(end_date as string);
      if (search) filters.search = search as string;

      const pagination: any = {};
      if (page) pagination.page = parseInt(page as string, 10);
      if (limit) pagination.limit = parseInt(limit as string, 10);
      if (sort) pagination.sort = sort as string;
      if (cursor) pagination.cursor = cursor as string;
      if (pagination_type) pagination.pagination_type = pagination_type as 'offset' | 'cursor';

      const result = await post_service.get_posts(
        filters,
        pagination,
        req.user.user_id,
        req.user.role
      );

      res.status(200).json({
        STATUS: 'SUCCESSFUL',
        ERROR_CODE: '',
        ERROR_FILTER: '',
        ERROR_DESCRIPTION: '',
        DB_DATA: result,
      });
    } catch (error: any) {
      // console.error('FILE: post.controller.ts | get_posts | Error:', error);

      res.status(400).json({
        STATUS: 'ERROR',
        ERROR_FILTER: 'TECHNICAL_ISSUE',
        ERROR_CODE: 'VTAPP-POST004',
        ERROR_DESCRIPTION: error.message || 'Failed to get posts',
      });
    }
  }

  async get_post_by_id(req: Request, res: Response): Promise<void> {
    try {
      // console.log('FILE: post.controller.ts | get_post_by_id | Get post by ID request received');

      if (!req.user) {
        res.status(401).json({
          STATUS: 'ERROR',
          ERROR_FILTER: 'USER_END_VIOLATION',
          ERROR_CODE: 'VTAPP-POST005',
          ERROR_DESCRIPTION: 'Authentication required',
        });
        return;
      }

      const { id } = req.params;

      const post = await post_service.get_post_by_id(id, req.user.user_id, req.user.role);

      if (!post) {
        res.status(404).json({
          STATUS: 'ERROR',
          ERROR_FILTER: 'INVALID_REQUEST',
          ERROR_CODE: 'VTAPP-POST006',
          ERROR_DESCRIPTION: 'Post not found',
        });
        return;
      }

      res.status(200).json({
        STATUS: 'SUCCESSFUL',
        ERROR_CODE: '',
        ERROR_FILTER: '',
        ERROR_DESCRIPTION: '',
        DB_DATA: post,
      });
    } catch (error: any) {
      // console.error('FILE: post.controller.ts | get_post_by_id | Error:', error);

      if (error.message === 'Unauthorized to access this post') {
        res.status(403).json({
          STATUS: 'ERROR',
          ERROR_FILTER: 'USER_END_VIOLATION',
          ERROR_CODE: 'VTAPP-POST007',
          ERROR_DESCRIPTION: error.message,
        });
        return;
      }

      res.status(400).json({
        STATUS: 'ERROR',
        ERROR_FILTER: 'TECHNICAL_ISSUE',
        ERROR_CODE: 'VTAPP-POST008',
        ERROR_DESCRIPTION: error.message || 'Failed to get post',
      });
    }
  }

  async update_post(req: Request, res: Response): Promise<void> {
    try {
      // console.log('FILE: post.controller.ts | update_post | Update post request received');

      if (!req.user) {
        res.status(401).json({
          STATUS: 'ERROR',
          ERROR_FILTER: 'USER_END_VIOLATION',
          ERROR_CODE: 'VTAPP-POST009',
          ERROR_DESCRIPTION: 'Authentication required',
        });
        return;
      }

      const { id } = req.params;
      const update_data: any = {};

      if (req.body.content !== undefined) update_data.content = req.body.content;
      if (req.body.platform !== undefined) update_data.platform = req.body.platform;
      if (req.body.scheduled_at !== undefined) update_data.scheduled_at = new Date(req.body.scheduled_at);
      if (req.body.status !== undefined) update_data.status = req.body.status;

      const updated_post = await post_service.update_post(
        id,
        update_data,
        req.user.user_id,
        req.user.role
      );

      if (!updated_post) {
        // Emit event: post not found
        eventEmitter.emit('security:post:update', {
          action: 'update',
          status: 'failure',
          user_id: req.user.user_id,
          post_id: id,
          error_message: 'Post not found',
        }, req);
        
        res.status(404).json({
          STATUS: 'ERROR',
          ERROR_FILTER: 'INVALID_REQUEST',
          ERROR_CODE: 'VTAPP-POST010',
          ERROR_DESCRIPTION: 'Post not found',
        });
        return;
      }

      // Emit event: successful post update
      eventEmitter.emit('security:post:update', {
        action: 'update',
        status: 'success',
        user_id: req.user.user_id,
        user_info: {
          email: req.user.email,
          role: req.user.role,
        },
        post_id: id,
        updated_fields: Object.keys(update_data),
      }, req);

      res.status(200).json({
        STATUS: 'SUCCESSFUL',
        ERROR_CODE: '',
        ERROR_FILTER: '',
        ERROR_DESCRIPTION: '',
        DB_DATA: updated_post,
      });
    } catch (error: any) {
      // console.error('FILE: post.controller.ts | update_post | Error:', error);

      // Emit event: failed post update (including authorization failures)
      if (error.message === 'Unauthorized to update this post' || error.message === 'Cannot edit published posts') {
        eventEmitter.emit('security:authorization:failure', {
          action: 'update',
          resource_type: 'post',
          resource_id: req.params.id,
          user_id: req.user?.user_id || 'unknown',
          error_message: error.message,
        }, req);
        
        res.status(403).json({
          STATUS: 'ERROR',
          ERROR_FILTER: 'USER_END_VIOLATION',
          ERROR_CODE: 'VTAPP-POST011',
          ERROR_DESCRIPTION: error.message,
        });
        return;
      }

      eventEmitter.emit('security:post:update', {
        action: 'update',
        status: 'failure',
        user_id: req.user?.user_id || 'unknown',
        post_id: req.params.id,
        error_message: error.message,
      }, req);

      res.status(400).json({
        STATUS: 'ERROR',
        ERROR_FILTER: 'INVALID_REQUEST',
        ERROR_CODE: 'VTAPP-POST012',
        ERROR_DESCRIPTION: error.message || 'Failed to update post',
      });
    }
  }

  async delete_post(req: Request, res: Response): Promise<void> {
    try {
      // console.log('FILE: post.controller.ts | delete_post | Delete post request received');

      if (!req.user) {
        res.status(401).json({
          STATUS: 'ERROR',
          ERROR_FILTER: 'USER_END_VIOLATION',
          ERROR_CODE: 'VTAPP-POST013',
          ERROR_DESCRIPTION: 'Authentication required',
        });
        return;
      }

      const { id } = req.params;

      const deleted = await post_service.delete_post(id, req.user.user_id, req.user.role);

      if (!deleted) {
        // Emit event: post not found
        eventEmitter.emit('security:post:delete', {
          action: 'delete',
          status: 'failure',
          user_id: req.user.user_id,
          post_id: id,
          error_message: 'Post not found',
        }, req);
        
        res.status(404).json({
          STATUS: 'ERROR',
          ERROR_FILTER: 'INVALID_REQUEST',
          ERROR_CODE: 'VTAPP-POST014',
          ERROR_DESCRIPTION: 'Post not found',
        });
        return;
      }

      // Emit event: successful post deletion
      eventEmitter.emit('security:post:delete', {
        action: 'delete',
        status: 'success',
        user_id: req.user.user_id,
        user_info: {
          email: req.user.email,
          role: req.user.role,
        },
        post_id: id,
      }, req);

      res.status(200).json({
        STATUS: 'SUCCESSFUL',
        ERROR_CODE: '',
        ERROR_FILTER: '',
        ERROR_DESCRIPTION: '',
        DB_DATA: { message: 'Post deleted successfully' },
      });
    } catch (error: any) {
      // console.error('FILE: post.controller.ts | delete_post | Error:', error);

      // Emit event: failed post deletion (including authorization failures)
      if (error.message === 'Unauthorized to delete this post' || error.message === 'Cannot delete published posts') {
        eventEmitter.emit('security:authorization:failure', {
          action: 'delete',
          resource_type: 'post',
          resource_id: req.params.id,
          user_id: req.user?.user_id || 'unknown',
          error_message: error.message,
        }, req);
        
        res.status(403).json({
          STATUS: 'ERROR',
          ERROR_FILTER: 'USER_END_VIOLATION',
          ERROR_CODE: 'VTAPP-POST015',
          ERROR_DESCRIPTION: error.message,
        });
        return;
      }

      eventEmitter.emit('security:post:delete', {
        action: 'delete',
        status: 'failure',
        user_id: req.user?.user_id || 'unknown',
        post_id: req.params.id,
        error_message: error.message,
      }, req);

      res.status(400).json({
        STATUS: 'ERROR',
        ERROR_FILTER: 'INVALID_REQUEST',
        ERROR_CODE: 'VTAPP-POST016',
        ERROR_DESCRIPTION: error.message || 'Failed to delete post',
      });
    }
  }
}

export default new post_controller();

