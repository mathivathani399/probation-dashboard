import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import KPIPlan, { AchievementStatus } from '../models/KPIPlan';
import KPITemplate from '../models/KPITemplate';
import Employee from '../models/Employee';
import { UserRole } from '../models/User';
import { NotificationType } from '../models/Notification';
import { createNotification } from '../services/notificationService';

const canAccessEmployee = (user: any, employee: any): boolean => {
  if (user.role === UserRole.HR) return true;
  if (employee.reportingManager?.toString() === user._id.toString()) return true;
  if (employee.userId?.toString() === user._id.toString()) return true;
  return false;
};

export const triggerKPISetup = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { employeeId, templateId } = req.body;

    if (!employeeId || !templateId) {
      res.status(400).json({ error: 'employeeId and templateId are required' });
      return;
    }

    const employee = await Employee.findById(employeeId);
    if (!employee) {
      res.status(404).json({ error: 'Employee not found' });
      return;
    }

    const template = await KPITemplate.findById(templateId);
    if (!template) {
      res.status(404).json({ error: 'KPI template not found' });
      return;
    }

    const clonedKpis = template.kpis.map((item) => ({
      month: item.month,
      focusArea: item.focusArea,
      kpi: item.kpi,
      measurement: item.measurement,
      target: item.target,
      dueDate:
        item.month === 1
          ? employee.month1ReviewDate
          : item.month === 2
          ? employee.month2ReviewDate
          : employee.month3ReviewDate,
      achievementStatus: AchievementStatus.NOT_STARTED,
    }));

    let plan = employee.kpiPlan ? await KPIPlan.findById(employee.kpiPlan) : null;
    if (plan && plan.status === 'DRAFT') {
      plan.templateId = template._id;
      plan.kpis = clonedKpis as any;
      await plan.save();
    } else {
      plan = await KPIPlan.create({
        employeeId: employee._id,
        templateId: template._id,
        status: 'DRAFT',
        kpis: clonedKpis,
        changeLog: [],
      });
    }

    employee.kpiPlan = plan._id;
    employee.kpiSetupStatus = 'DRAFT';
    await employee.save();

    await createNotification({
      recipient: employee.reportingManager,
      type: NotificationType.KPI_SETUP_INITIATED,
      title: 'KPI Setup Initiated',
      message: `HR assigned template "${template.name}" for ${employee.name}. Please customize and publish their 3-month KPI plan.`,
      relatedEmployee: employee._id,
      relatedKPIPlan: plan._id,
      actionUrl: `/employees/${employee._id}`,
    });

    res.status(201).json(plan);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const getKPIPlanByEmployee = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { employeeId } = req.params;
    const employee = await Employee.findById(employeeId);

    if (!employee) {
      res.status(404).json({ error: 'Employee not found' });
      return;
    }

    if (!canAccessEmployee(req.user, employee)) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    const plan = await KPIPlan.findOne({ employeeId: employee._id });
    if (!plan) {
      res.status(404).json({ error: 'KPI plan not found' });
      return;
    }

    res.json(plan);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const customizeKPIPlan = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { kpis, reason, customizations } = req.body;

    const plan = await KPIPlan.findById(id);
    if (!plan) {
      res.status(404).json({ error: 'KPI plan not found' });
      return;
    }

    const employee = await Employee.findById(plan.employeeId);
    if (!employee) {
      res.status(404).json({ error: 'Employee not found' });
      return;
    }

    const isHR = req.user.role === UserRole.HR;
    const isManager = employee.reportingManager.toString() === req.user._id.toString();
    if (!isHR && !isManager) {
      res.status(403).json({ error: 'Only HR or the reporting manager can customize KPIs' });
      return;
    }

    if (plan.status === 'PUBLISHED' && (!reason || !reason.trim())) {
      res.status(400).json({ error: 'A reason is required to modify a published KPI plan' });
      return;
    }

    if (Array.isArray(kpis)) {
      plan.kpis = kpis;
    }
    if (customizations !== undefined) {
      plan.customizations = customizations;
    }

    if (plan.status === 'PUBLISHED') {
      plan.changeLog.push({
        changedBy: req.user._id,
        changeDate: new Date(),
        reason: reason.trim(),
        changes: `Updated KPIs (${plan.kpis.length} total items)`,
      });

      await createNotification({
        recipient: employee.userId,
        type: NotificationType.KPI_PLAN_REVISED,
        title: 'KPI Plan Revised',
        message: `Your probation KPI plan was updated. Reason: ${reason.trim()}`,
        relatedEmployee: employee._id,
        relatedKPIPlan: plan._id,
        actionUrl: `/`,
      });

      await createNotification({
        recipient: employee.hrOwner,
        type: NotificationType.KPI_PLAN_REVISED,
        title: 'KPI Plan Revised',
        message: `KPI plan for ${employee.name} was revised. Reason: ${reason.trim()}`,
        relatedEmployee: employee._id,
        relatedKPIPlan: plan._id,
        actionUrl: `/employees/${employee._id}`,
      });
    }

    await plan.save();
    res.json(plan);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const publishKPIPlan = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const plan = await KPIPlan.findById(id);

    if (!plan) {
      res.status(404).json({ error: 'KPI plan not found' });
      return;
    }

    const employee = await Employee.findById(plan.employeeId);
    if (!employee) {
      res.status(404).json({ error: 'Employee not found' });
      return;
    }

    const isHR = req.user.role === UserRole.HR;
    const isManager = employee.reportingManager.toString() === req.user._id.toString();
    if (!isHR && !isManager) {
      res.status(403).json({ error: 'Only HR or the reporting manager can publish KPIs' });
      return;
    }

    plan.status = 'PUBLISHED';
    plan.publishedAt = new Date();
    plan.publishedBy = req.user._id;
    await plan.save();

    employee.kpiSetupStatus = 'PUBLISHED';
    await employee.save();

    await createNotification({
      recipient: employee.userId,
      type: NotificationType.KPI_PLAN_PUBLISHED,
      title: 'KPI Plan Published',
      message: `Your 3-month probation KPI plan has been published by ${req.user.name}.`,
      relatedEmployee: employee._id,
      relatedKPIPlan: plan._id,
      actionUrl: `/`,
    });

    await createNotification({
      recipient: employee.hrOwner,
      type: NotificationType.KPI_PLAN_PUBLISHED,
      title: 'KPI Plan Published',
      message: `${req.user.name} published the KPI plan for ${employee.name}.`,
      relatedEmployee: employee._id,
      relatedKPIPlan: plan._id,
      actionUrl: `/employees/${employee._id}`,
    });

    res.json(plan);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const updateKPIItem = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id, kpiItemId } = req.params;
    const {
      actualOutcome,
      evidence,
      employeeNotes,
      achievementStatus,
      managerFeedback,
      managerRating,
    } = req.body;

    const plan = await KPIPlan.findById(id);
    if (!plan) {
      res.status(404).json({ error: 'KPI plan not found' });
      return;
    }

    const employee = await Employee.findById(plan.employeeId);
    if (!employee) {
      res.status(404).json({ error: 'Employee not found' });
      return;
    }

    if (!canAccessEmployee(req.user, employee)) {
      res.status(403).json({ error: 'Access denied' });
      return;
    }

    const kpiItem = (plan.kpis as any).id(kpiItemId);
    if (!kpiItem) {
      res.status(404).json({ error: 'KPI item not found' });
      return;
    }

    if (actualOutcome !== undefined) kpiItem.actualOutcome = actualOutcome;
    if (evidence !== undefined) kpiItem.evidence = evidence;
    if (employeeNotes !== undefined) kpiItem.employeeNotes = employeeNotes;
    if (achievementStatus !== undefined) kpiItem.achievementStatus = achievementStatus;

    const isHR = req.user.role === UserRole.HR;
    const isManager = employee.reportingManager.toString() === req.user._id.toString();
    if (isHR || isManager) {
      if (managerFeedback !== undefined) kpiItem.managerFeedback = managerFeedback;
      if (managerRating !== undefined) kpiItem.managerRating = managerRating;
    }

    kpiItem.lastUpdatedBy = req.user._id;
    kpiItem.lastUpdatedAt = new Date();

    await plan.save();
    res.json(plan);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
