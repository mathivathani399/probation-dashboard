import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import Notification from '../models/Notification';
import { getUserNotifications, markAsRead } from '../services/notificationService';

export const getMyNotifications = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { unreadOnly = 'false' } = req.query;

    const notifications = await getUserNotifications(
      req.user._id,
      unreadOnly === 'true'
    );

    const unreadCount = await Notification.countDocuments({
      recipient: req.user._id,
      read: false,
    });

    res.json({ notifications, unreadCount });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const markNotificationAsRead = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const notification = await Notification.findById(id);
    if (!notification) {
      res.status(404).json({ error: 'Notification not found' });
      return;
    }

    if (notification.recipient.toString() !== req.user._id.toString()) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    const updated = await markAsRead(id);
    res.json(updated);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const markAllAsRead = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await Notification.updateMany(
      { recipient: req.user._id, read: false },
      { read: true, readAt: new Date() }
    );

    res.json({ message: 'All notifications marked as read' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
