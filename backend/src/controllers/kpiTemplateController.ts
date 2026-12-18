import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import KPITemplate from '../models/KPITemplate';
import xlsx from 'xlsx';
import fs from 'fs';

export const createTemplate = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, role, department, description, kpis } = req.body;

    if (!name || !role || !kpis || kpis.length === 0) {
      res.status(400).json({ error: 'Missing required fields' });
      return;
    }

    const template = await KPITemplate.create({
      name,
      role,
      department,
      description,
      kpis,
      createdBy: req.user._id,
    });

    res.status(201).json(template);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const getAllTemplates = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { role, department, isActive = 'true' } = req.query;

    const filter: any = { isActive: isActive === 'true' };
    if (role) filter.role = role;
    if (department) filter.department = department;

    const templates = await KPITemplate.find(filter)
      .populate('createdBy', 'name email')
      .sort({ role: 1, version: -1 });

    res.json({ templates, total: templates.length });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const getTemplateById = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const template = await KPITemplate.findById(id)
      .populate('createdBy', 'name email');

    if (!template) {
      res.status(404).json({ error: 'Template not found' });
      return;
    }

    res.json(template);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const updateTemplate = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const updates = req.body;

    // Create new version instead of updating
    const oldTemplate = await KPITemplate.findById(id);
    if (!oldTemplate) {
      res.status(404).json({ error: 'Template not found' });
      return;
    }

    oldTemplate.isActive = false;
    await oldTemplate.save();

    const newTemplate = await KPITemplate.create({
      ...oldTemplate.toObject(),
      ...updates,
      _id: undefined,
      version: oldTemplate.version + 1,
      createdBy: req.user._id,
      createdAt: undefined,
      updatedAt: undefined,
    });

    res.json(newTemplate);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const deleteTemplate = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const template = await KPITemplate.findByIdAndUpdate(
      id,
      { isActive: false },
      { new: true }
    );

    if (!template) {
      res.status(404).json({ error: 'Template not found' });
      return;
    }

    res.json({ message: 'Template deactivated successfully', template });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const importFromExcel = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'No file uploaded' });
      return;
    }

    const workbook = xlsx.readFile(req.file.path);
    const kpis: any[] = [];

    // Parse each sheet (Month-1, Month-2, Month-3)
    for (let month = 1; month <= 3; month++) {
      const sheetName = `KPI Sheet Month-${month}`;
      const sheet = workbook.Sheets[sheetName];
      
      if (!sheet) continue;
      
      const data = xlsx.utils.sheet_to_json(sheet);
      
      data.forEach((row: any) => {
        if (row['Focus Area'] && row['KPI (What I\'ll Track)']) {
          kpis.push({
            month,
            focusArea: row['Focus Area'],
            kpi: row['KPI (What I\'ll Track)'],
            measurement: row['How It\'s Measured'] || '',
            target: row['Target (This Month)'] || '',
          });
        }
      });
    }

    // Clean up uploaded file
    fs.unlinkSync(req.file.path);

    if (kpis.length === 0) {
      res.status(400).json({ error: 'No KPIs found in Excel file' });
      return;
    }

    res.json({ 
      message: 'Excel parsed successfully',
      kpis,
      totalKPIs: kpis.length 
    });
  } catch (error: any) {
    // Clean up file on error
    if (req.file) {
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({ error: error.message });
  }
};
