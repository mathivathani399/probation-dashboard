import Notification, { INotification, NotificationType } from '../models/Notification';
import { sendEmail } from './emailService';
import User from '../models/User';
import { Types } from 'mongoose';

interface CreateNotificationParams {
  recipient: Types.ObjectId;
  type: NotificationType;
  title: string;
  message: string;
  relatedEmployee?: Types.ObjectId;
  relatedReview?: Types.ObjectId;
  relatedKPIPlan?: Types.ObjectId;
  actionUrl?: string;
  sendEmailNow?: boolean;
}

export const createNotification = async (params: CreateNotificationParams): Promise<INotification> => {
  const notification = await Notification.create(params);
  
  // Send email if requested
  if (params.sendEmailNow) {
    try {
      const user = await User.findById(params.recipient);
      if (user && user.email) {
        await sendEmail({
          to: user.email,
          subject: params.title,
          html: `
            <h2>${params.title}</h2>
            <p>${params.message}</p>
            ${params.actionUrl ? `<p><a href="${params.actionUrl}">View Details</a></p>` : ''}
          `,
        });
        
        notification.emailSent = true;
        notification.emailSentAt = new Date();
        await notification.save();
      }
    } catch (error) {
      console.error('Failed to send email notification:', error);
    }
  }
  
  return notification;
};

export const markAsRead = async (notificationId: string): Promise<INotification | null> => {
  return await Notification.findByIdAndUpdate(
    notificationId,
    { read: true, readAt: new Date() },
    { new: true }
  );
};

export const getUserNotifications = async (
  userId: Types.ObjectId,
  unreadOnly: boolean = false
): Promise<INotification[]> => {
  const filter: any = { recipient: userId };
  if (unreadOnly) {
    filter.read = false;
  }
  
  return await Notification.find(filter)
    .sort({ createdAt: -1 })
    .limit(50)
    .populate('relatedEmployee', 'name employeeId')
    .exec();
};
