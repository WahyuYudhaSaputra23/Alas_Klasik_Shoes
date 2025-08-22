const { validationResult } = require('express-validator');
const Service = require('../models/Service');
const { ValidationError } = require('../utils/errorHandler');
const { catchAsync } = require('../middlewares/errorMiddleware');
const { getFileUrl, deleteFile } = require('../middlewares/uploadMiddleware');
const path = require('path');

// Get all services (public access for active services, admin can see all)
const getAllServices = catchAsync(async (req, res, next) => {
  const { 
    page = 1, 
    limit = 10, 
    search = '', 
    category = '', 
    active_only = req.user?.role !== 'admin' // Non-admin users only see active services
  } = req.query;
  
  const result = await Service.findAll({
    page: parseInt(page),
    limit: parseInt(limit),
    search,
    category,
    active_only: active_only === 'true' || active_only === true
  });

  res.status(200).json({
    status: 'success',
    data: {
      services: result.services,
      pagination: {
        total: result.total,
        page: result.page,
        totalPages: result.totalPages,
        limit: parseInt(limit)
      }
    }
  });
});

// Get active services only (public endpoint)
const getActiveServices = catchAsync(async (req, res, next) => {
  const services = await Service.getActiveServices();
  
  res.status(200).json({
    status: 'success',
    data: {
      services
    }
  });
});

// Get single service
const getService = catchAsync(async (req, res, next) => {
  const service = await Service.findById(req.params.id);
  
  res.status(200).json({
    status: 'success',
    data: {
      service
    }
  });
});

// Create new service (admin only)
const createService = catchAsync(async (req, res, next) => {
  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ValidationError('Invalid input data: ' + errors.array().map(err => err.msg).join(', '));
  }

  const { name, description, price, duration, category, is_active } = req.body;

  // Handle image upload
  let imageUrl = null;
  if (req.file) {
    imageUrl = getFileUrl(req, `services/${req.file.filename}`);
  }

  const newService = await Service.create({
    name,
    description,
    price,
    duration,
    category,
    image: imageUrl,
    is_active
  });

  res.status(201).json({
    status: 'success',
    data: {
      service: newService
    }
  });
});

// Update service (admin only)
const updateService = catchAsync(async (req, res, next) => {
  // Check for validation errors
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw new ValidationError('Invalid input data: ' + errors.array().map(err => err.msg).join(', '));
  }

  const { name, description, price, duration, category, is_active } = req.body;

  // Get existing service to check for old image
  const existingService = await Service.findById(req.params.id);

  // Handle image upload
  let imageUrl = existingService.image; // Keep existing image by default
  if (req.file) {
    // Delete old image if it exists
    if (existingService.image) {
      const oldImagePath = existingService.image.replace(/^.*\/uploads\//, '');
      const fullOldImagePath = path.join(__dirname, '../../uploads/', oldImagePath);
      deleteFile(fullOldImagePath);
    }
    imageUrl = getFileUrl(req, `services/${req.file.filename}`);
  }

  const updatedService = await Service.update(req.params.id, {
    name,
    description,
    price,
    duration,
    category,
    image: imageUrl,
    is_active
  });

  res.status(200).json({
    status: 'success',
    data: {
      service: updatedService
    }
  });
});

// Delete service (admin only)
const deleteService = catchAsync(async (req, res, next) => {
  const result = await Service.delete(req.params.id);

  res.status(200).json({
    status: 'success',
    message: result.message
  });
});

// Get service categories
const getServiceCategories = catchAsync(async (req, res, next) => {
  const categories = Service.getCategories();
  
  res.status(200).json({
    status: 'success',
    data: {
      categories
    }
  });
});

// Get popular services
const getPopularServices = catchAsync(async (req, res, next) => {
  const { limit = 5 } = req.query;
  const services = await Service.getPopularServices(parseInt(limit));
  
  res.status(200).json({
    status: 'success',
    data: {
      services
    }
  });
});

// Toggle service status (admin only)
const toggleServiceStatus = catchAsync(async (req, res, next) => {
  const service = await Service.findById(req.params.id);
  const updatedService = await Service.update(req.params.id, { 
    is_active: !service.is_active 
  });
  
  res.status(200).json({
    status: 'success',
    data: {
      service: updatedService
    },
    message: `Service ${updatedService.is_active ? 'activated' : 'deactivated'} successfully`
  });
});

module.exports = {
  getAllServices,
  getActiveServices,
  getService,
  createService,
  updateService,
  deleteService,
  getServiceCategories,
  getPopularServices,
  toggleServiceStatus
};
