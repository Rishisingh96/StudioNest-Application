import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuth } from '../../../context/AuthContext';
import { useAppDispatch } from '../../../hooks/useAppDispatch';
import { addToCart } from '../../../redux/cartSlice';
import '../../../styles/studio.css';

const MAX_TOTAL_IMAGES = 1000;

interface SizeOption {
  value: string;
  label: string;
  price: number;
}

const SIZE_OPTIONS: SizeOption[] = [
  { value: 'passport', label: 'Passport Size', price: 20 },
  { value: '4x6', label: '4x6-30', price: 30 },
  { value: '5x7', label: '5x7-50', price: 50 },
  { value: '6x8', label: '6x8-70', price: 70 },
  { value: '8x10', label: '8x10-100', price: 100 },
  { value: 'a4', label: 'A4', price: 150 },
];

const PASSPORT_COMBOS = [
  { value: '3', label: '3 Photos', price: 20 },
  { value: '6', label: '6 Photos', price: 30 },
  { value: '9', label: '9 Photos', price: 40 },
  { value: '12', label: '12 Photos', price: 50 },
];

interface PassportEntry {
  id: string;
  file: File | null;
  preview: string;
  quantity: string;
  price: number;
}

interface ImageItem {
  id: string;
  file: File;
  preview: string;
}

interface Section {
  id: number;
  title: string;
  required: boolean;
  fixedSize: string;
  size: string;
  images: ImageItem[];
  passportPhotos: PassportEntry[];
}

const createPassportEntry = (): PassportEntry => ({
  id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  file: null,
  preview: '',
  quantity: '',
  price: 0,
});

const createSection = (
  id: number,
  title: string,
  required: boolean,
  fixedSize: string = ''
): Section => ({
  id,
  title,
  required,
  fixedSize,
  size: fixedSize || '',
  images: [],
  passportPhotos: fixedSize === 'passport' ? [createPassportEntry()] : [],
});

const INITIAL_SECTIONS: Section[] = [
  createSection(1, 'Photo 1', true, 'passport'),
  createSection(2, 'Photo 2', false),
  createSection(3, 'Photo 3', false),
  createSection(4, 'Photo 4', false),
];

const PhotoPrinting: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const dispatch = useAppDispatch();
  const [sections, setSections] = useState<Section[]>(INITIAL_SECTIONS);
  const [uploading, setUploading] = useState<boolean>(false);
  const [orderPlaced, setOrderPlaced] = useState<boolean>(false);
  const [addedToCart, setAddedToCart] = useState<boolean>(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const getPriceBySize = (size: string): number => {
    const option = SIZE_OPTIONS.find((item) => item.value === size);
    return option ? option.price : 0;
  };

  const totalImagesCount = useMemo(
    () =>
      sections.reduce((sum, section) => {
        if (section.fixedSize === 'passport') {
          const passportCount = section.passportPhotos.filter((entry) => entry.file).length;
          return sum + passportCount;
        }
        return sum + section.images.length;
      }, 0),
    [sections]
  );

  const sectionSummaries = useMemo(
    () =>
      sections.map((section) => {
        if (section.fixedSize === 'passport') {
          const sectionTotal = section.passportPhotos.reduce(
            (sum, entry) => sum + (entry.file ? entry.price : 0),
            0
          );
          return {
            ...section,
            pricePerImage: 0,
            sectionTotal,
            imageCount: section.passportPhotos.filter((entry) => entry.file).length,
          };
        }

        const pricePerImage = getPriceBySize(section.size);
        const sectionTotal = section.images.length * pricePerImage;
        return {
          ...section,
          pricePerImage,
          sectionTotal,
          imageCount: section.images.length,
        };
      }),
    [sections]
  );

  const finalTotal = useMemo(
    () => sectionSummaries.reduce((sum, section) => sum + section.sectionTotal, 0),
    [sectionSummaries]
  );

  const hasValidSelections = useMemo(() => {
    return sections.every((section) => {
      if (section.fixedSize === 'passport') {
        const uploaded = section.passportPhotos.filter((entry) => entry.file);
        if (uploaded.length === 0) return false;
        const hasMissingQuantity = uploaded.some((entry) => !entry.quantity);
        if (hasMissingQuantity) return false;
        return true;
      }

      if (section.required && section.images.length === 0) return false;
      if (section.images.length > 0 && !section.size) return false;
      return true;
    });
  }, [sections]);

  const isOrderDisabled = uploading || !hasValidSelections || totalImagesCount === 0;

  const addImagesToSection = (sectionIndex: number, fileList: FileList | null) => {
    const selectedFiles = Array.from(fileList || []);
    if (selectedFiles.length === 0) return;

    const availableSlots = MAX_TOTAL_IMAGES - totalImagesCount;
    if (availableSlots <= 0) {
      toast.warning(`Maximum ${MAX_TOTAL_IMAGES} images allowed.`);
      return;
    }

    const filesToAdd: ImageItem[] = selectedFiles.slice(0, availableSlots).map((file, idx) => ({
      id: `${Date.now()}-${sectionIndex}-${idx}-${file.name}`,
      file,
      preview: URL.createObjectURL(file),
    }));

    setSections((prev) =>
      prev.map((section, idx) =>
        idx === sectionIndex
          ? {
              ...section,
              images: [...section.images, ...filesToAdd],
            }
          : section
      )
    );
    setErrors((prev) => ({ ...prev, [sectionIndex]: '', firstPhoto: '' }));

    if (selectedFiles.length > availableSlots) {
      toast.warning(`Only ${availableSlots} images were added due to 1000 image limit.`);
    }
  };

  const removeImage = (sectionIndex: number, imageId: string) => {
    setSections((prev) =>
      prev.map((section, idx) =>
        idx === sectionIndex
          ? {
              ...section,
              images: section.images.filter((img) => img.id !== imageId),
            }
          : section
      )
    );
  };

  const addPassportEntry = () => {
    if (totalImagesCount >= MAX_TOTAL_IMAGES) {
      toast.warning(`Maximum ${MAX_TOTAL_IMAGES} images allowed.`);
      return;
    }

    setSections((prev) =>
      prev.map((section, idx) =>
        idx === 0
          ? {
              ...section,
              passportPhotos: [...section.passportPhotos, createPassportEntry()],
            }
          : section
      )
    );
  };

  const handlePassportImageChange = (entryId: string, fileList: FileList | null) => {
    const selectedFile = fileList?.[0];
    if (!selectedFile) return;

    const photoOne = sections[0];
    const targetEntry = photoOne?.passportPhotos.find((entry) => entry.id === entryId);
    const isReplacingExisting = !!targetEntry?.file;

    if (!isReplacingExisting && totalImagesCount >= MAX_TOTAL_IMAGES) {
      toast.warning(`Maximum ${MAX_TOTAL_IMAGES} images allowed.`);
      return;
    }

    setSections((prev) =>
      prev.map((section, idx) => {
        if (idx !== 0) return section;
        return {
          ...section,
          passportPhotos: section.passportPhotos.map((entry) =>
            entry.id === entryId
              ? { ...entry, file: selectedFile, preview: URL.createObjectURL(selectedFile) }
              : entry
          ),
        };
      })
    );
    setErrors((prev) => ({ ...prev, firstPhoto: '', [`passportQuantity-${entryId}`]: '' }));
  };

  const handlePassportQuantityChange = (entryId: string, quantityValue: string) => {
    const selectedCombo = PASSPORT_COMBOS.find((combo) => combo.value === quantityValue);

    setSections((prev) =>
      prev.map((section, idx) => {
        if (idx !== 0) return section;
        return {
          ...section,
          passportPhotos: section.passportPhotos.map((entry) =>
            entry.id === entryId
              ? {
                  ...entry,
                  quantity: quantityValue,
                  price: selectedCombo ? selectedCombo.price : 0,
                }
              : entry
          ),
        };
      })
    );
    setErrors((prev) => ({ ...prev, [`passportQuantity-${entryId}`]: '' }));
  };

  const removePassportEntry = (entryId: string) => {
    setSections((prev) =>
      prev.map((section, idx) => {
        if (idx !== 0) return section;
        const filtered = section.passportPhotos.filter((entry) => entry.id !== entryId);
        return {
          ...section,
          passportPhotos: filtered.length > 0 ? filtered : [createPassportEntry()],
        };
      })
    );
    setErrors((prev) => {
      const next = { ...prev };
      delete next[`passportQuantity-${entryId}`];
      return next;
    });
  };

  const handleSizeChange = (sectionIndex: number, size: string) => {
    setSections((prev) =>
      prev.map((section, idx) => {
        if (idx !== sectionIndex) return section;
        if (section.fixedSize) return section;
        return { ...section, size };
      })
    );
    setErrors((prev) => ({ ...prev, [sectionIndex]: '' }));
  };

  const validateOrder = (): boolean => {
    const nextErrors: Record<string, string> = {};

    const passportSection = sections[0];
    const uploadedPassportPhotos = passportSection.passportPhotos.filter((entry) => entry.file);

    if (uploadedPassportPhotos.length === 0) {
      nextErrors.firstPhoto = 'Photo 1 is required (Passport section).';
    }

    sections.forEach((section, index) => {
      if (section.fixedSize === 'passport') {
        section.passportPhotos.forEach((entry) => {
          if (entry.file && !entry.quantity) {
            nextErrors[`passportQuantity-${entry.id}`] = 'Please select passport photo quantity.';
          }
        });
        return;
      }
      if (section.images.length > 0 && !section.size) {
        nextErrors[index] = `Please select size for ${section.title}.`;
      }
    });

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const buildPayload = () => {
    const photos = sections
      .filter((section) =>
        section.fixedSize === 'passport'
          ? section.passportPhotos.some((entry) => entry.file)
          : section.images.length > 0
      )
      .map((section) => {
        if (section.fixedSize === 'passport') {
          const validEntries = section.passportPhotos.filter((entry) => entry.file);
          return {
            section: section.title,
            size: 'Passport',
            quantity: validEntries.reduce((sum, entry) => sum + Number(entry.quantity || 0), 0),
            price: validEntries.reduce((sum, entry) => sum + entry.price, 0),
            fileName: validEntries.map((e) => e.file?.name).join(', '),
          };
        }

        return {
          section: section.title,
          size: section.size === 'passport' ? 'Passport' : section.size.toUpperCase(),
          quantity: section.images.length,
          price: section.images.length * getPriceBySize(section.size),
          fileName: section.images.map((img) => img.file.name).join(', '),
        };
      });

    return {
      serviceType: 'photo-printing',
      photos,
      totalPrice: finalTotal,
    };
  };

  const collectSelectedImageFiles = (): File[] => {
    const collected: File[] = [];
    sections.forEach((sec) => {
      sec.passportPhotos.forEach((p) => {
        if (p.file) collected.push(p.file);
      });
      sec.images.forEach((img) => {
        if (img.file) collected.push(img.file);
      });
    });
    return collected;
  };

  const uploadSelectedPhotos = async (token: string) => {
    const filesToUpload = collectSelectedImageFiles();
    if (filesToUpload.length === 0) return [];
    const formData = new FormData();
    filesToUpload.forEach((f) => formData.append('images', f));
    const res = await fetch('/api/album-images/upload', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: formData,
    });
    if (!res.ok) return [];
    const json = await res.json().catch(() => ({}));
    return Array.isArray(json?.data?.uploadedFiles)
      ? json.data.uploadedFiles.map((f: any) => ({
          originalName: f.originalName,
          filename: f.filename,
          path: f.path,
          size: f.size,
          mimetype: f.mimetype,
          imageUrl: f.url,
          publicId: f.publicId,
          pages: 1,
        }))
      : [];
  };

  const handleAddToCart = async () => {
    if (!validateOrder()) {
      toast.warning('Please complete required selections before adding to cart.');
      return;
    }
    setUploading(true);
    try {
      const uploadedFiles = user ? await uploadSelectedPhotos(user.token) : [];
      const payload = { ...buildPayload(), files: uploadedFiles };
      dispatch(
        addToCart({
          productId: `studio-photo-printing-${Date.now()}`,
          itemType: 'studio',
          name: `Photo Printing (${totalImagesCount} photos)`,
          price: finalTotal,
          qty: 1,
          imageUrl: '/StudioNestLogo.png',
          detailsText: `${payload.photos.length} section(s) · ${totalImagesCount} image(s)`,
          studioPayload: payload,
        })
      );
      setAddedToCart(true);
      toast.success('Photo Printing added to your Cart!', {
        description: `${totalImagesCount} image(s) — ₹${finalTotal}`,
        action: {
          label: 'View Cart',
          onClick: () => navigate('/cart'),
        },
      });
    } finally {
      setUploading(false);
    }
  };

  const handleOrderNow = async () => {
    if (!user) {
      toast.error('Please login to place an order');
      navigate('/login');
      return;
    }

    if (!validateOrder()) {
      toast.warning('Please complete required selections before ordering.');
      return;
    }

    setUploading(true);
    try {
      const uploadedFiles = await uploadSelectedPhotos(user.token);
      const payload = { ...buildPayload(), files: uploadedFiles };

      const response = await fetch('/api/orders/document', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${user.token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => ({}));

      if (response.ok) {
        const orderId = data.order?.id || data.order?._id || data._id;
        setOrderPlaced(true);
        toast.success('Photo Printing order placed successfully!');
        setTimeout(() => {
          navigate(orderId ? `/order/studio/${orderId}` : '/profile');
        }, 1200);
      } else {
        toast.error(data.message || 'Order placement failed');
      }
    } catch (error: any) {
      console.error('Error placing photo printing order:', error);
      toast.error(error.message || 'Error placing order');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="service-detail-container">
      <div className="service-detail-header">
        <button className="back-button" onClick={() => navigate('/studio/document')}>
          ← Back to Document Services
        </button>
        <div className="service-detail-info">
          <div className="service-detail-icon">
            <span className="icon-emoji">🖼️</span>
          </div>
          <div>
            <h1 className="service-detail-title">Photo Printing</h1>
            <p className="service-detail-description">
              Bulk upload photos with section-wise pricing (up to 1000 images)
            </p>
          </div>
        </div>
      </div>

      {orderPlaced ? (
        <div className="success-message">
          <h2>🎉 Order Placed Successfully!</h2>
          <p>Redirecting to Document Services...</p>
        </div>
      ) : (
        <div className="notes-printing-container">
          <div className="upload-section">
            <h3>Upload Photos</h3>
            <p className="upload-hint">
              Total uploaded: {totalImagesCount}/{MAX_TOTAL_IMAGES}
            </p>
            {errors.firstPhoto && <p className="error-message">{errors.firstPhoto}</p>}

            {sectionSummaries.map((section, index) => (
              <div key={section.id} className="uploaded-files" style={{ marginBottom: '20px' }}>
                <h4>
                  {section.title} {section.required ? '(Required)' : '(Optional)'}
                </h4>

                {section.fixedSize === 'passport' ? (
                  <>
                    {section.passportPhotos.map((entry, entryIndex) => (
                      <div
                        key={entry.id}
                        style={{
                          border: '1px solid #e6e6e6',
                          borderRadius: '10px',
                          padding: '12px',
                          marginTop: '12px',
                        }}
                      >
                        <p style={{ marginBottom: '10px', fontWeight: 600 }}>
                          Passport Entry {entryIndex + 1}
                        </p>
                        <div className="file-upload-area">
                          <input
                            type="file"
                            accept=".jpg,.jpeg,.png,.webp"
                            onChange={(e) => handlePassportImageChange(entry.id, e.target.files)}
                            disabled={uploading}
                            id={`passport-upload-${entry.id}`}
                          />
                          <label
                            htmlFor={`passport-upload-${entry.id}`}
                            className="upload-label"
                          >
                            <span className="upload-icon">📷</span>
                            <span>Upload passport photo</span>
                            <span className="upload-hint">JPG, PNG, WEBP</span>
                          </label>
                        </div>

                        <div style={{ marginTop: '10px' }}>
                          <label className="input-label">
                            <span>Select Quantity Combo</span>
                            <select
                              className="quantity-input"
                              value={entry.quantity}
                              onChange={(e) =>
                                handlePassportQuantityChange(entry.id, e.target.value)
                              }
                              disabled={uploading}
                            >
                              <option value="">Choose quantity</option>
                              {PASSPORT_COMBOS.map((option) => (
                                <option key={option.value} value={option.value}>
                                  {option.label} - ₹{option.price}
                                </option>
                              ))}
                            </select>
                          </label>
                        </div>

                        <div className="price-display" style={{ marginTop: '10px' }}>
                          <div className="price-item">
                            <span>Combo Price:</span>
                            <strong>₹{entry.file ? entry.price : 0}</strong>
                          </div>
                        </div>

                        {errors[`passportQuantity-${entry.id}`] && (
                          <p className="error-message">
                            {errors[`passportQuantity-${entry.id}`]}
                          </p>
                        )}

                        <div
                          style={{
                            display: 'flex',
                            gap: '12px',
                            alignItems: 'center',
                            marginTop: '12px',
                          }}
                        >
                          {entry.preview && (
                            <img
                              src={entry.preview}
                              alt={entry.file?.name || `passport-${entryIndex + 1}`}
                              style={{
                                width: '90px',
                                height: '90px',
                                objectFit: 'cover',
                                borderRadius: '8px',
                              }}
                            />
                          )}
                          <button
                            type="button"
                            className="remove-file-btn"
                            style={{
                              position: 'static',
                              width: 'auto',
                              height: '36px',
                              padding: '0 14px',
                              borderRadius: '8px',
                            }}
                            onClick={() => removePassportEntry(entry.id)}
                            disabled={uploading}
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}

                    <button
                      type="button"
                      className="order-btn"
                      style={{ marginTop: '12px', width: 'auto', padding: '10px 14px' }}
                      onClick={addPassportEntry}
                      disabled={uploading || section.passportPhotos.length >= MAX_TOTAL_IMAGES}
                    >
                      Add More Passport Photo
                    </button>

                    <div className="price-display" style={{ marginTop: '12px' }}>
                      <div className="price-item">
                        <span>Uploaded Passport Photos:</span>
                        <strong>{section.imageCount}</strong>
                      </div>
                      <div className="price-item total">
                        <span>Passport Section Total:</span>
                        <strong>₹{section.sectionTotal}</strong>
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="file-upload-area">
                      <input
                        type="file"
                        multiple={!section.fixedSize}
                        accept=".jpg,.jpeg,.png,.webp"
                        onChange={(e) => addImagesToSection(index, e.target.files)}
                        disabled={uploading}
                        id={`photo-upload-${section.id}`}
                      />
                      <label htmlFor={`photo-upload-${section.id}`} className="upload-label">
                        <span className="upload-icon">📷</span>
                        <span>
                          {section.fixedSize
                            ? `Upload ${section.title} image`
                            : `Upload multiple images for ${section.title}`}
                        </span>
                        <span className="upload-hint">JPG, PNG, WEBP</span>
                      </label>
                    </div>

                    <div style={{ marginTop: '10px' }}>
                      <label className="input-label">
                        <span>Select Size</span>
                        <select
                          className="quantity-input"
                          value={section.size}
                          onChange={(e) => handleSizeChange(index, e.target.value)}
                          disabled={uploading || !!section.fixedSize}
                        >
                          <option value="">Choose size</option>
                          {SIZE_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>

                    <div className="price-display" style={{ marginTop: '10px' }}>
                      <div className="price-item">
                        <span>Images:</span>
                        <strong>{section.images.length}</strong>
                      </div>
                      <div className="price-item">
                        <span>Price/Image:</span>
                        <strong>₹{section.pricePerImage}</strong>
                      </div>
                      <div className="price-item total">
                        <span>Section Total:</span>
                        <strong>₹{section.sectionTotal}</strong>
                      </div>
                    </div>

                    {errors[index] && <p className="error-message">{errors[index]}</p>}

                    {section.images.length > 0 && (
                      <div
                        style={{
                          display: 'flex',
                          gap: '10px',
                          flexWrap: 'wrap',
                          marginTop: '12px',
                        }}
                      >
                        {section.images.map((image) => (
                          <div key={image.id} style={{ position: 'relative' }}>
                            <img
                              src={image.preview}
                              alt={image.file.name}
                              style={{
                                width: '90px',
                                height: '90px',
                                objectFit: 'cover',
                                borderRadius: '8px',
                              }}
                            />
                            <button
                              type="button"
                              className="remove-file-btn"
                              style={{
                                position: 'absolute',
                                top: '-8px',
                                right: '-8px',
                                width: '22px',
                                height: '22px',
                              }}
                              onClick={() => removeImage(index, image.id)}
                              disabled={uploading}
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            ))}
          </div>

          <div className="price-section">
            <div className="price-display">
              <div className="price-item">
                <span>Total Images:</span>
                <strong>{totalImagesCount}</strong>
              </div>
              <div className="price-item total">
                <span>Final Total:</span>
                <strong>₹{finalTotal}</strong>
              </div>
            </div>

            {addedToCart && (
              <div
                style={{
                  background: 'rgba(16, 185, 129, 0.12)',
                  border: '1px solid #10b981',
                  color: '#6ee7b7',
                  padding: '12px 16px',
                  borderRadius: '8px',
                  marginBottom: '12px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '10px',
                }}
              >
                <span>✓ Photo Printing added to your Cart ({totalImagesCount} images · ₹{finalTotal})</span>
                <button
                  type="button"
                  className="btn"
                  style={{ padding: '6px 14px', fontSize: '0.85rem' }}
                  onClick={() => navigate('/cart')}
                >
                  Go to Cart →
                </button>
              </div>
            )}

            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn"
                style={{ background: '#3f3f46', flex: 1 }}
                onClick={handleAddToCart}
                disabled={isOrderDisabled}
              >
                🛒 Add to Cart
              </button>
              <button className="order-btn" style={{ flex: 1 }} onClick={handleOrderNow} disabled={isOrderDisabled}>
                {uploading ? 'Processing...' : '⚡ Order Now'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PhotoPrinting;
