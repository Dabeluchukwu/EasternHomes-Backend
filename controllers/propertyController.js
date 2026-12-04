import Property from "../models/Property.js";
import { uploadToR2, deleteFromR2 } from "../utils/r2Helpers.js";

// @desc    Get all properties
// @route   GET /api/properties
export const getProperties = async (req, res) => {
  try {
    const properties = await Property.find().sort({ createdAt: -1 });
    res.json(properties);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc    Get single property
// @route   GET /api/properties/:id
export const getPropertyById = async (req, res) => {
  try {
    const property = await Property.findById(req.params.id);
    if (!property)
      return res.status(404).json({ message: "Property not found" });
    res.json(property);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc    Get distinct categories
// @route   GET /api/properties/categories
export const getCategories = async (req, res) => {
  try {
    const categories = await Property.distinct("category");
    res.json(categories);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc    Rename a category (bulk update)
// @route   PUT /api/properties/categories/rename
export const renameCategory = async (req, res) => {
  const { oldCategory, newCategory } = req.body;

  if (!oldCategory || !newCategory) {
    return res
      .status(400)
      .json({ message: "Both old and new category are required" });
  }

  try {
    const result = await Property.updateMany(
      { category: oldCategory },
      { category: newCategory },
    );
    res.json({
      message: "Category renamed",
      modifiedCount: result.modifiedCount,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc    Create a property
// @route   POST /api/properties
export const createProperty = async (req, res) => {
  try {
    const {
      title,
      category,
      description,
      price,
      location,
      bedrooms,
      bathrooms,
      size,
    } = req.body;

    if (!req.files || req.files.length === 0) {
      return res
        .status(400)
        .json({ message: "At least one image is required" });
    }

    // Upload all images to R2 in parallel
    const imageResults = await Promise.all(
      req.files.map((file) =>
        uploadToR2(file.buffer, file.mimetype, file.originalname),
      ),
    );

    const property = await Property.create({
      title,
      category,
      description,
      images: imageResults,
      price: Number(price),
      location,
      bedrooms: bedrooms ? Number(bedrooms) : undefined,
      bathrooms: bathrooms ? Number(bathrooms) : undefined,
      size,
    });

    res.status(201).json(property);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc    Update a property
// @route   PUT /api/properties/:id
export const updateProperty = async (req, res) => {
  try {
    const property = await Property.findById(req.params.id);
    if (!property)
      return res.status(404).json({ message: "Property not found" });

    // Update text fields if provided
    const fields = [
      "title",
      "category",
      "description",
      "price",
      "location",
      "bedrooms",
      "bathrooms",
      "size",
    ];
    fields.forEach((field) => {
      if (req.body[field] !== undefined) {
        property[field] =
          field === "price" || field === "bedrooms" || field === "bathrooms"
            ? Number(req.body[field])
            : req.body[field];
      }
    });

    // Handle new images (append to existing)
    if (req.files && req.files.length > 0) {
      const imageResults = await Promise.all(
        req.files.map((file) =>
          uploadToR2(file.buffer, file.mimetype, file.originalname),
        ),
      );
      property.images.push(...imageResults);
    }

    // In updateProperty — parse removeImageKeys safely
    if (req.body.removeImageKeys) {
      let keysToRemove = [];
      try {
        const parsed = JSON.parse(req.body.removeImageKeys);
        keysToRemove = Array.isArray(parsed) ? parsed : [parsed];
      } catch {
        keysToRemove = [req.body.removeImageKeys];
      }

      // Filter empty strings (defensive against double-stringify bugs)
      keysToRemove = keysToRemove.filter(Boolean);

      for (const key of keysToRemove) {
        try {
          await deleteFromR2(key);
        } catch (err) {
          console.error(`Failed to delete R2 key ${key}:`, err.message);
        }
      }

      property.images = property.images.filter(
        (img) => !keysToRemove.includes(img.key),
      );
    }

    const updated = await property.save();
    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// @desc    Delete a property
// @route   DELETE /api/properties/:id
export const deleteProperty = async (req, res) => {
  try {
    const property = await Property.findById(req.params.id);
    if (!property)
      return res.status(404).json({ message: "Property not found" });

    // Delete all images from R2
    for (const img of property.images) {
      try {
        await deleteFromR2(img.key);
      } catch (err) {
        console.error(`Failed to delete R2 key ${img.key}:`, err.message);
      }
    }

    await property.deleteOne();
    res.json({ message: "Property deleted" });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};
