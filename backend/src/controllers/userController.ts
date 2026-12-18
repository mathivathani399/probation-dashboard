import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import User, { UserRole } from '../models/User';

export const getAllUsers = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { role, department, search, isActive = 'true' } = req.query;
    
    const filter: any = { isActive: isActive === 'true' };
    
    if (role) filter.role = role;
    if (department) filter.department = department;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { employeeId: { $regex: search, $options: 'i' } },
      ];
    }
    
    const users = await User.find(filter)
      .select('-__v')
      .sort({ name: 1 });
    
    res.json({ users, total: users.length });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const getUserById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    
    const user = await User.findById(id).select('-__v');
    
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    
    // Users can only view their own profile unless they're HR
    if (req.user.role !== UserRole.HR && req.user._id.toString() !== id) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }
    
    res.json(user);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const updateUserRole = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { role, department, employeeId } = req.body;
    
    if (!Object.values(UserRole).includes(role)) {
      res.status(400).json({ error: 'Invalid role' });
      return;
    }
    
    const user = await User.findByIdAndUpdate(
      id,
      { role, department, employeeId },
      { new: true, runValidators: true }
    );
    
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    
    res.json(user);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const updateUser = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { name, department } = req.body;
    
    // Users can only update their own profile unless they're HR
    if (req.user.role !== UserRole.HR && req.user._id.toString() !== id) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }
    
    const updateData: any = {};
    if (name) updateData.name = name;
    if (department) updateData.department = department;
    
    const user = await User.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    );
    
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    
    res.json(user);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const deactivateUser = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    
    const user = await User.findByIdAndUpdate(
      id,
      { isActive: false },
      { new: true }
    );
    
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    
    res.json({ message: 'User deactivated successfully', user });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
