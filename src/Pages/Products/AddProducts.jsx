import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { X, UploadCloud } from "lucide-react";
import api from "../../Services/api";

const emptyVariant = () => ({
  sku: "",
  stock: "",
  color: "",
  size: "",
  images: [],
});

const inputClass =
  "w-full rounded-xl border border-gray-300 bg-white px-4 py-3 text-gray-700 outline-none transition focus:border-[#421713]";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const MAX_IMAGES = 10;

const AddProducts = () => {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    productName: "",
    price: "",
    category: "",
    brand: "",
    stock: "",
    description: "",
    size: "",
    gender: "Unisex",
    isFeatured: false,
    isPublished: true,
    isBestSeller: false,
  });

  const [categories, setCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState("");

  const [brands, setBrands] = useState([]);
  const [brandsLoading, setBrandsLoading] = useState(true);
  const [brandsError, setBrandsError] = useState("");

  // MAIN PRODUCT IMAGES
  const [images, setImages] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);

  // PRODUCT VARIANTS
  const [variants, setVariants] = useState([emptyVariant()]);
  const [variantPreviews, setVariantPreviews] = useState([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // ==========================================
  // FETCH CATEGORIES
  // ==========================================

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        setCategoriesLoading(true);

        const res = await api.get("/categories");
        const data = res.data;

        const categoryList = Array.isArray(data)
          ? data
          : data.categories || data.data?.categories || [];

        setCategories(
          categoryList.filter((category) => category.isActive !== false),
        );
      } catch (err) {
        console.error("Fetch categories error:", err);

        setCategoriesError(
          err.response?.data?.message || "Failed to load categories",
        );
      } finally {
        setCategoriesLoading(false);
      }
    };

    fetchCategories();
  }, []);

  // ==========================================
  // FETCH BRANDS
  // ==========================================

  useEffect(() => {
    const fetchBrands = async () => {
      try {
        setBrandsLoading(true);

        const res = await api.get("/brands");
        const data = res.data;

        const brandList = Array.isArray(data)
          ? data
          : data.brands || data.data?.brands || [];

        setBrands(brandList.filter((brand) => brand.isActive !== false));
      } catch (err) {
        console.error("Fetch brands error:", err);

        setBrandsError(err.response?.data?.message || "Failed to load brands");
      } finally {
        setBrandsLoading(false);
      }
    };

    fetchBrands();
  }, []);

  // ==========================================
  // MAIN IMAGE PREVIEWS
  // ==========================================

  useEffect(() => {
    const previews = images.map((file) => URL.createObjectURL(file));

    setImagePreviews(previews);

    return () => {
      previews.forEach((url) => {
        URL.revokeObjectURL(url);
      });
    };
  }, [images]);

  // ==========================================
  // VARIANT IMAGE PREVIEWS
  // ==========================================

  useEffect(() => {
    const previews = variants.map((variant) =>
      variant.images.map((file) => URL.createObjectURL(file)),
    );

    setVariantPreviews(previews);

    return () => {
      previews.flat().forEach((url) => {
        URL.revokeObjectURL(url);
      });
    };
  }, [variants]);

  // ==========================================
  // GENERAL FORM INPUT
  // ==========================================

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    setError("");
  };

  // ==========================================
  // STATUS CHECKBOXES
  // ==========================================

  const handleStatusChange = (e) => {
    const { name, checked } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: checked,
    }));
  };

  // ==========================================
  // MAIN PRODUCT IMAGE UPLOAD
  // ==========================================

  const handleImageChange = (e) => {
    const selectedFiles = Array.from(e.target.files || []);

    // RESET INPUT SO SAME FILE CAN BE SELECTED AGAIN
    e.target.value = "";

    if (!selectedFiles.length) return;

    // VALIDATE IMAGE FILES
    const invalidFile = selectedFiles.find(
      (file) => !file.type.startsWith("image/") || file.size > MAX_IMAGE_SIZE,
    );

    if (invalidFile) {
      setError("Please select valid images under 5 MB each.");
      return;
    }

    // CHECK MAXIMUM IMAGE COUNT
    if (images.length + selectedFiles.length > MAX_IMAGES) {
      setError("You can upload a maximum of 10 product images.");
      return;
    }

    // ADD NEW IMAGES
    setImages((prev) => [...prev, ...selectedFiles]);

    setError("");
  };

  // ==========================================
  // REMOVE MAIN PRODUCT IMAGE
  // ==========================================

  const removeMainImage = (index) => {
    setImages((prev) => prev.filter((_, i) => i !== index));

    setError("");
  };

  // ==========================================
  // ADD VARIANT
  // ==========================================

  const addVariant = () => {
    setVariants((prev) => [...prev, emptyVariant()]);
  };

  // ==========================================
  // REMOVE VARIANT
  // ==========================================

  const removeVariant = (index) => {
    setVariants((prev) => prev.filter((_, i) => i !== index));
  };

  // ==========================================
  // UPDATE VARIANT FIELD
  // ==========================================

  const handleVariantChange = (index, field, value) => {
    setVariants((prev) =>
      prev.map((variant, i) => {
        if (i !== index) return variant;

        // When a color changes, reuse that color's gallery if another
        // size variant already has one. Otherwise start with an empty gallery.
        if (field === "color") {
          const normalizedColor = value.trim().toLowerCase();
          const matchingVariant = prev.find(
            (item, itemIndex) =>
              itemIndex !== index &&
              item.color.trim().toLowerCase() === normalizedColor &&
              item.images.length > 0,
          );

          return {
            ...variant,
            color: value,
            images: matchingVariant ? [...matchingVariant.images] : [],
          };
        }

        return { ...variant, [field]: value };
      }),
    );

    setError("");
  };

  // ==========================================
  // VARIANT IMAGE UPLOAD
  // ==========================================

  const handleVariantImages = (index, files) => {
    const selectedFiles = Array.from(files || []);
    if (!selectedFiles.length) return;

    const invalidFile = selectedFiles.find(
      (file) => !file.type.startsWith("image/") || file.size > MAX_IMAGE_SIZE,
    );

    if (invalidFile) {
      setError("Variant images must be valid images under 5 MB each.");
      return;
    }

    const selectedColor = variants[index]?.color.trim().toLowerCase();

    if (!selectedColor) {
      setError("Please enter the color before uploading its images.");
      return;
    }

    const sameColorVariants = variants.filter(
      (variant) => variant.color.trim().toLowerCase() === selectedColor,
    );
    const currentImageCount = Math.max(
      0,
      ...sameColorVariants.map((variant) => variant.images.length),
    );

    if (currentImageCount + selectedFiles.length > MAX_IMAGES) {
      setError("You can upload a maximum of 10 images for each color.");
      return;
    }

    // Keep one shared gallery for every size variant of this color.
    setVariants((prev) =>
      prev.map((variant) =>
        variant.color.trim().toLowerCase() === selectedColor
          ? { ...variant, images: [...variant.images, ...selectedFiles] }
          : variant,
      ),
    );

    setError("");
  };

  // ==========================================
  // REMOVE VARIANT IMAGE
  // ==========================================

  const removeVariantImage = (variantIndex, imageIndex) => {
    const selectedColor = variants[variantIndex]?.color.trim().toLowerCase();
    if (!selectedColor) return;

    setVariants((prev) =>
      prev.map((variant) =>
        variant.color.trim().toLowerCase() === selectedColor
          ? {
              ...variant,
              images: variant.images.filter((_, i) => i !== imageIndex),
            }
          : variant,
      ),
    );

    setError("");
  };

  // ==========================================
  // VALIDATE FORM
  // ==========================================

  const validateForm = () => {
    if (
      !formData.productName.trim() ||
      !formData.price.trim() ||
      !formData.category ||
      !formData.brand ||
      !formData.description.trim() ||
      formData.stock === "" ||
      images.length === 0
    ) {
      setError(
        "Please fill all required fields and upload at least one product image.",
      );

      return false;
    }

    // PRICE VALIDATION
    const priceString = formData.price.trim();
    const priceValue = Number(priceString);

    if (
      !/^\d+(\.\d{1,2})?$/.test(priceString) ||
      !Number.isFinite(priceValue) ||
      priceValue <= 0
    ) {
      setError("Please enter a valid price. Example: 3500 or 3500.50.");

      return false;
    }

    // OVERALL STOCK VALIDATION
    if (
      !Number.isInteger(Number(formData.stock)) ||
      Number(formData.stock) < 0
    ) {
      setError("Please enter a valid product stock.");
      return false;
    }

    // VARIANT VALIDATION
    if (variants.length === 0) {
      setError("Please add at least one variant.");
      return false;
    }

    // SKU VALIDATION
    const usedSkus = variants.map((variant) =>
      variant.sku.trim().toLowerCase(),
    );

    if (usedSkus.some((sku) => !sku)) {
      setError("Please enter a SKU for every variant.");

      return false;
    }

    if (new Set(usedSkus).size !== usedSkus.length) {
      setError("Every variant must have a unique SKU.");

      return false;
    }

    // COLOR + SIZE COMBINATION VALIDATION
    const combinations = variants.map(
      (variant) =>
        `${variant.color.trim().toLowerCase()}-${variant.size.trim().toLowerCase()}`,
    );

    if (
      combinations.some(
        (combination) =>
          combination.startsWith("-") || combination.endsWith("-"),
      )
    ) {
      setError("Please enter both Color and Size for every variant.");

      return false;
    }

    if (new Set(combinations).size !== combinations.length) {
      setError("This Color and Size combination already exists.");

      return false;
    }

    // VARIANT STOCK AND OPTION VALIDATION
    for (const variant of variants) {
      if (
        variant.stock === "" ||
        !Number.isInteger(Number(variant.stock)) ||
        Number(variant.stock) < 0
      ) {
        setError("Please enter valid stock for every variant.");

        return false;
      }

      if (!variant.color.trim() || !variant.size.trim()) {
        setError("Please enter Color and Size for every variant.");

        return false;
      }
    }

    return true;
  };

  // ==========================================
  // SUBMIT PRODUCT
  // ==========================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");

    if (!validateForm()) return;

    try {
      setLoading(true);

      const data = new FormData();

      // PRODUCT INFORMATION
      data.append("productName", formData.productName.trim());

      const enteredPrice = formData.price.trim();

      data.append("price", enteredPrice);

      data.append("category", formData.category);
      data.append("brand", formData.brand);
      data.append("stock", formData.stock);

      data.append("description", formData.description.trim());

      data.append("gender", formData.gender);

      data.append("isFeatured", String(formData.isFeatured));

      data.append("isPublished", String(formData.isPublished));

      data.append("isBestSeller", String(formData.isBestSeller));

      data.append("salesCount", "0");

      // PRODUCT SIZES
      const sizes = formData.size
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);

      data.append("size", JSON.stringify(sizes));

      // MAIN PRODUCT IMAGES
      images.forEach((file) => {
        data.append("images", file);
      });

      // VARIANT DATA
      const variantData = variants.map((variant) => ({
        sku: variant.sku.trim(),
        stock: Number(variant.stock),

        options: [
          {
            name: "Color",
            value: variant.color.trim(),
          },
          {
            name: "Size",
            value: variant.size.trim(),
          },
        ],
      }));

      data.append("variants", JSON.stringify(variantData));

      // VARIANT IMAGES
      variants.forEach((variant, index) => {
        variant.images.forEach((file) => {
          data.append(`variantImages_${index}`, file);
        });
      });

      // API REQUEST
      const response = await api.post("/products", data);

      if (response.data.success) {
        alert("Product added successfully!");

        navigate("/admin/products");
      } else {
        setError(response.data.message || "Product could not be added.");
      }
    } catch (err) {
      console.error("Product upload error:", err.response?.data || err);

      setError(
        err.response?.data?.message ||
          "Failed to add product. Please check your connection.",
      );
    } finally {
      setLoading(false);
    }
  };

  // ==========================================
  // UI
  // ==========================================

  return (
    <div className="min-h-screen bg-[#f8f5f0] p-4 md:p-6">
      <div className="mx-auto max-w-5xl">
        {/* HEADER */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-[#421713]">Add New Product</h1>

          <p className="mt-2 text-gray-500">
            Add products to your CHRONOS collection.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-xl bg-white p-5 shadow-sm md:p-8"
        >
          {/* PRODUCT INFORMATION */}
          <h2 className="mb-6 text-xl font-semibold text-[#421713]">
            Product Information
          </h2>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {/* PRODUCT NAME */}
            <div>
              <label className="mb-2 block font-medium text-gray-700">
                Product Name *
              </label>

              <input
                type="text"
                name="productName"
                value={formData.productName}
                onChange={handleChange}
                placeholder="Enter product name"
                className={inputClass}
                required
              />
            </div>

            {/* PRICE */}
            <div>
              <label className="mb-2 block font-medium text-gray-700">
                Price *
              </label>

              <input
                type="text"
                inputMode="decimal"
                name="price"
                value={formData.price}
                onChange={handleChange}
                placeholder="Enter price"
                className={inputClass}
                required
              />

              <p className="mt-1 text-xs text-gray-400">
                Example: 3500 or 3500.50
              </p>
            </div>

            {/* CATEGORY */}
            <div>
              <label className="mb-2 block font-medium text-gray-700">
                Category *
              </label>

              <select
                name="category"
                value={formData.category}
                onChange={handleChange}
                disabled={categoriesLoading || categories.length === 0}
                className={`${inputClass} disabled:bg-gray-100`}
                required
              >
                <option value="">
                  {categoriesLoading
                    ? "Loading categories..."
                    : categories.length === 0
                      ? "No categories available"
                      : "Select Category"}
                </option>

                {categories.map((category) => (
                  <option key={category._id} value={category.name}>
                    {category.name}
                  </option>
                ))}
              </select>

              {categoriesError && (
                <p className="mt-2 text-sm text-red-600">{categoriesError}</p>
              )}

              {!categoriesLoading && categories.length === 0 && (
                <p className="mt-2 text-sm text-gray-500">
                  Create a category first.{" "}
                  <Link
                    to="/admin/categories/add"
                    className="font-medium text-blue-600 hover:underline"
                  >
                    Add Category
                  </Link>
                </p>
              )}
            </div>

            {/* BRAND */}
            <div>
              <label className="mb-2 block font-medium text-gray-700">
                Brand *
              </label>

              <select
                name="brand"
                value={formData.brand}
                onChange={handleChange}
                disabled={brandsLoading || brands.length === 0}
                className={`${inputClass} disabled:bg-gray-100`}
                required
              >
                <option value="">
                  {brandsLoading
                    ? "Loading brands..."
                    : brands.length === 0
                      ? "No brands available"
                      : "Select Brand"}
                </option>

                {brands.map((brand) => (
                  <option key={brand._id} value={brand.name}>
                    {brand.name}
                  </option>
                ))}
              </select>

              {brandsError && (
                <p className="mt-2 text-sm text-red-600">{brandsError}</p>
              )}

              {!brandsLoading && brands.length === 0 && (
                <p className="mt-2 text-sm text-gray-500">
                  Create a brand first.{" "}
                  <Link
                    to="/admin/brands/add"
                    className="font-medium text-blue-600 hover:underline"
                  >
                    Add Brand
                  </Link>
                </p>
              )}
            </div>

            {/* GENDER */}
            <div>
              <label className="mb-2 block font-medium text-gray-700">
                Gender *
              </label>

              <select
                name="gender"
                value={formData.gender}
                onChange={handleChange}
                className={inputClass}
                required
              >
                <option value="His">His</option>
                <option value="Her">Her</option>
                <option value="Unisex">Unisex</option>
              </select>
            </div>

            {/* PRODUCT STOCK */}
            <div>
              <label className="mb-2 block font-medium text-gray-700">
                Product Stock *
              </label>

              <input
                type="number"
                name="stock"
                min="0"
                step="1"
                value={formData.stock}
                onChange={handleChange}
                placeholder="Enter overall stock"
                className={inputClass}
                required
              />

              <p className="mt-1 text-xs text-gray-400">
                Overall product stock. Variant stock is managed separately.
              </p>
            </div>

            {/* AVAILABLE SIZES */}
            <div className="md:col-span-2">
              <label className="mb-2 block font-medium text-gray-700">
                Available Sizes
              </label>

              <input
                type="text"
                name="size"
                value={formData.size}
                onChange={handleChange}
                placeholder="Example: 37, 38, 39, 40"
                className={inputClass}
              />

              <p className="mt-1 text-xs text-gray-400">
                Optional product-level size list. The actual variant sizes are
                saved separately below.
              </p>
            </div>

            {/* DESCRIPTION */}
            <div className="md:col-span-2">
              <label className="mb-2 block font-medium text-gray-700">
                Description *
              </label>

              <textarea
                name="description"
                rows="5"
                value={formData.description}
                onChange={handleChange}
                placeholder="Enter product description"
                className={inputClass}
                required
              />
            </div>

            {/* ================================= */}
            {/* MAIN PRODUCT IMAGE UPLOAD */}
            {/* ================================= */}

            <div className="md:col-span-2">
              <label className="mb-2 block font-medium text-gray-700">
                Product Images *
              </label>

              <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-gray-300 bg-gray-50 p-7 transition hover:border-[#421713] hover:bg-[#fcfaf9]">
                <UploadCloud size={30} className="mb-2 text-[#421713]" />

                <span className="font-medium text-[#421713]">
                  Click to upload product images
                </span>

                <span className="mt-1 text-xs text-gray-400">
                  Select multiple images at once
                </span>

                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  onChange={handleImageChange}
                  className="hidden"
                />
              </label>

              <p className="mt-2 text-xs text-gray-400">
                JPG, PNG, WEBP. Maximum 5 MB each. Maximum 10 images.
              </p>

              {/* MAIN IMAGE PREVIEWS */}
              {images.length > 0 && (
                <div className="mt-5">
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-sm font-semibold text-gray-700">
                      Selected Images ({images.length})
                    </p>

                    <p className="text-xs text-gray-400">
                      First image is the main image
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5">
                    {images.map((file, index) => (
                      <div
                        key={`${file.name}-${file.lastModified}-${index}`}
                        className="relative"
                      >
                        {/* SAFE IMAGE PREVIEW */}
                        {imagePreviews[index] && (
                          <img
                            src={imagePreviews[index]}
                            alt={`Product image ${index + 1}`}
                            className="h-32 w-full rounded-lg border border-gray-200 object-cover"
                          />
                        )}

                        {/* MAIN IMAGE LABEL */}
                        {index === 0 && (
                          <span className="absolute bottom-2 left-2 rounded bg-[#421713] px-2 py-1 text-xs text-white">
                            Main Image
                          </span>
                        )}

                        {/* REMOVE IMAGE */}
                        <button
                          type="button"
                          onClick={() => removeMainImage(index)}
                          className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-red-600 text-white shadow transition hover:bg-red-700"
                          title="Remove image"
                        >
                          <X size={15} />
                        </button>

                        <p className="mt-2 truncate text-xs text-gray-500">
                          {file.name}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* ================================= */}
          {/* PRODUCT VARIANTS */}
          {/* ================================= */}

          <div className="mt-10 border-t border-gray-200 pt-8">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-4">
              <h2 className="text-xl font-bold text-[#421713]">
                Product Variants
              </h2>

              <button
                type="button"
                onClick={addVariant}
                className="rounded-lg border border-[#421713] px-4 py-2 text-sm font-medium text-[#421713] transition hover:bg-[#421713] hover:text-white"
              >
                + Add Variant
              </button>
            </div>

            <p className="mb-6 text-sm text-gray-500">
              Create one variant for each Color and Size combination. For
              example, Blue / 38 and Blue / 39 are two separate variants.
            </p>

            <div className="space-y-5">
              {variants.map((variant, index) => (
                <div
                  key={index}
                  className="rounded-xl border border-gray-200 bg-[#fcfaf9] p-5 md:p-6"
                >
                  {/* VARIANT HEADER */}
                  <div className="mb-6 flex items-center justify-between">
                    <div>
                      <h3 className="text-base font-bold text-gray-800">
                        Variant #{index + 1}
                      </h3>

                      <p className="mt-1 text-xs text-gray-400">
                        Individual color, size and stock
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeVariant(index)}
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-red-50 text-red-600 transition hover:bg-red-100"
                      title="Remove variant"
                    >
                      <X size={19} />
                    </button>
                  </div>

                  {/* SKU AND STOCK */}
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    <div>
                      <label className="mb-2 block text-sm font-semibold text-gray-700">
                        SKU *
                      </label>

                      <input
                        type="text"
                        value={variant.sku}
                        onChange={(e) =>
                          handleVariantChange(index, "sku", e.target.value)
                        }
                        placeholder="Example: SHOE-BLUE-38"
                        className={inputClass}
                        required
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-sm font-semibold text-gray-700">
                        Stock *
                      </label>

                      <input
                        type="number"
                        min="0"
                        step="1"
                        value={variant.stock}
                        onChange={(e) =>
                          handleVariantChange(index, "stock", e.target.value)
                        }
                        placeholder="Enter stock"
                        className={inputClass}
                        required
                      />
                    </div>
                  </div>

                  {/* COLOR AND SIZE */}
                  <div className="mt-6">
                    <h4 className="mb-3 text-sm font-semibold text-gray-800">
                      Variant Options
                    </h4>

                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                      <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                          Color *
                        </label>

                        <input
                          type="text"
                          value={variant.color}
                          onChange={(e) =>
                            handleVariantChange(index, "color", e.target.value)
                          }
                          placeholder="Example: Blue"
                          className={inputClass}
                          required
                        />
                      </div>

                      <div>
                        <label className="mb-2 block text-sm font-medium text-gray-700">
                          Size *
                        </label>

                        <input
                          type="text"
                          value={variant.size}
                          onChange={(e) =>
                            handleVariantChange(index, "size", e.target.value)
                          }
                          placeholder="Example: 38"
                          className={inputClass}
                          required
                        />
                      </div>
                    </div>
                  </div>

                  {/* VARIANT IMAGES */}
                  <div className="mt-7">
                    <label className="mb-3 block text-sm font-semibold text-gray-800">
                      Variant Images
                    </label>

                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-dashed border-blue-300 bg-white px-5 py-4 text-sm font-medium text-blue-600 transition hover:border-blue-500 hover:bg-blue-50">
                      <UploadCloud size={21} />
                      Upload Color Images (All Angles)
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        multiple
                        className="hidden"
                        onChange={(e) => {
                          handleVariantImages(index, e.target.files);

                          e.target.value = "";
                        }}
                      />
                    </label>

                    <p className="mt-2 text-xs text-gray-400">
                      JPG, PNG or WEBP. Maximum 5 MB each. Up to 10 images per
                      color; shared across all sizes of that color.
                    </p>

                    {/* VARIANT IMAGE PREVIEWS */}
                    {variant.images.length > 0 && (
                      <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
                        {variant.images.map((file, imageIndex) => (
                          <div
                            key={`${file.name}-${file.lastModified}-${imageIndex}`}
                            className="relative"
                          >
                            {/* SAFE VARIANT PREVIEW */}
                            {variantPreviews[index]?.[imageIndex] && (
                              <img
                                src={variantPreviews[index][imageIndex]}
                                alt={`Variant ${index + 1} image ${imageIndex + 1}`}
                                className="h-28 w-full rounded-lg border border-gray-200 object-cover"
                              />
                            )}

                            {/* REMOVE VARIANT IMAGE */}
                            <button
                              type="button"
                              onClick={() =>
                                removeVariantImage(index, imageIndex)
                              }
                              className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full bg-red-600 text-white shadow transition hover:bg-red-700"
                              title="Remove image"
                            >
                              <X size={15} />
                            </button>

                            <p className="mt-2 truncate text-xs text-gray-500">
                              {file.name}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* ================================= */}
          {/* PRODUCT STATUS */}
          {/* ================================= */}

          <div className="mt-8 flex flex-wrap items-center gap-x-10 gap-y-5 border-t border-gray-200 pt-8">
            <label className="flex cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                name="isPublished"
                checked={formData.isPublished}
                onChange={handleStatusChange}
                className="h-5 w-5 cursor-pointer accent-[#421713]"
              />

              <span className="font-semibold text-gray-800">Published</span>
            </label>

            <label className="flex cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                name="isFeatured"
                checked={formData.isFeatured}
                onChange={handleStatusChange}
                className="h-5 w-5 cursor-pointer accent-[#421713]"
              />

              <span className="font-semibold text-gray-800">Featured</span>
            </label>

            <label className="flex cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                name="isBestSeller"
                checked={formData.isBestSeller}
                onChange={handleStatusChange}
                className="h-5 w-5 cursor-pointer accent-[#421713]"
              />

              <span className="font-semibold text-gray-800">Best Seller</span>
            </label>
          </div>

          {/* ================================= */}
          {/* ERROR MESSAGE */}
          {/* ================================= */}

          {error && (
            <div className="mt-6 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">
              {error}
            </div>
          )}

          {/* ================================= */}
          {/* BUTTONS */}
          {/* ================================= */}

          <div className="mt-8 flex flex-wrap gap-4">
            <button
              type="submit"
              disabled={
                loading ||
                categoriesLoading ||
                categories.length === 0 ||
                brandsLoading ||
                brands.length === 0
              }
              className="rounded-lg bg-[#421713] px-8 py-3 font-medium text-white transition hover:bg-[#5a241d] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Uploading..." : "Save Product"}
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() => navigate("/admin/products")}
              className="rounded-lg border border-gray-400 px-8 py-3 transition hover:bg-gray-100 disabled:opacity-50"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddProducts;
