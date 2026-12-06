const Categories = require("../../model/categories");

class CategoryController {
  static async getAll(req, res) {
    try {
      const where = {};
      if (req.query.section) {
        where.section = req.query.section;
      }
      const categories = await Categories.findAll({
        where,
        order: [["id", "ASC"]],
      });
      return res.status(200).json({ success: true, data: categories });
    } catch (err) {
      console.error(err);
      return res.status(500).json({
        success: false,
        message: "Failed to fetch categories",
        error: err.message,
      });
    }
  }

  static async create(req, res) {
    try {
      const { name, section } = req.body;
      if (!name) {
        return res
          .status(400)
          .json({ success: false, message: "Category name is required" });
      }
      const category = await Categories.create({
        name: name.trim(),
        section: section || "medical",
      });
      return res.status(201).json({
        success: true,
        message: "Category created successfully",
        data: category,
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({
        success: false,
        message: "Failed to create category",
        error: err.message,
      });
    }
  }

  static async update(req, res) {
    try {
      const { id } = req.params;
      const category = await Categories.findByPk(id);
      if (!category) {
        return res
          .status(404)
          .json({ success: false, message: "Category not found" });
      }
      await category.update({
        name: req.body.name ? req.body.name.trim() : category.name,
        section: req.body.section || category.section,
      });
      return res.status(200).json({
        success: true,
        message: "Category updated successfully",
        data: category,
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({
        success: false,
        message: "Failed to update category",
        error: err.message,
      });
    }
  }

  static async delete(req, res) {
    try {
      const { id } = req.params;
      const category = await Categories.findByPk(id);
      if (!category) {
        return res
          .status(404)
          .json({ success: false, message: "Category not found" });
      }
      await category.destroy();
      return res
        .status(200)
        .json({ success: true, message: "Category deleted successfully" });
    } catch (err) {
      console.error(err);
      return res.status(500).json({
        success: false,
        message: "Failed to delete category",
        error: err.message,
      });
    }
  }
}

module.exports = CategoryController;
