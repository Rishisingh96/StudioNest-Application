import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import '../../../styles/albumCreation.css';

const MAX_IMAGES = 1000;
const IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp', '.heic', '.heif'];

interface AlbumConfig {
  _id: string;
  id?: string;
  name: string;
  albumType?: string;
  folder?: string;
  images: string[];
  previewImages?: string[];
  imagesPerSheet: number;
  pricePerSheet: number;
}

interface UploadedFileItem {
  id: string;
  file: File;
  previewUrl: string;
}

interface OrderResult {
  albumType: string;
  totalImages: number;
  sheets: number;
  totalPrice: number;
  pricePerSheet?: number;
  imagesPerSheet?: number;
}

const STATIC_ALBUMS: AlbumConfig[] = [
  {
    _id: 'karizma',
    id: 'karizma',
    name: 'Karizma Album',
    folder: 'Karizma-album',
    images: [
      '/Karizma-album/karizma-album Collection 1.jpg',
      '/Karizma-album/karizma-album Collection 2.jpg',
      '/Karizma-album/karizma-album Collection 3.jpg',
      '/Karizma-album/karizma-album Collection 4.jpg',
      '/Karizma-album/karizma-album Collection 5.jpg',
      '/Karizma-album/karizma-album Collection 6.jpg',
    ],
    previewImages: [
      '/Karizma-album/karizma-album Collection 1.jpg',
      '/Karizma-album/karizma-album Collection 2.jpg',
      '/Karizma-album/karizma-album Collection 3.jpg',
      '/Karizma-album/karizma-album Collection 4.jpg',
      '/Karizma-album/karizma-album Collection 5.jpg',
      '/Karizma-album/karizma-album Collection 6.jpg',
    ],
    imagesPerSheet: 3,
    pricePerSheet: 100,
  },
  {
    _id: 'normal',
    id: 'normal',
    name: 'Normal Photo Album',
    folder: 'Normal-album',
    images: [
      '/Normal-album/Normal-album -1.jpg',
      '/Normal-album/Normal-album -2.jpg',
      '/Normal-album/Normal-album -3.jpg',
      '/Normal-album/Normal-album -4.jpg',
      '/Normal-album/Normal-album -5.jpg',
      '/Normal-album/Normal-album -6.jpg',
    ],
    previewImages: [
      '/Normal-album/Normal-album -1.jpg',
      '/Normal-album/Normal-album -2.jpg',
      '/Normal-album/Normal-album -3.jpg',
      '/Normal-album/Normal-album -4.jpg',
      '/Normal-album/Normal-album -5.jpg',
      '/Normal-album/Normal-album -6.jpg',
    ],
    imagesPerSheet: 6,
    pricePerSheet: 40,
  },
  {
    _id: 'digital',
    id: 'digital',
    name: 'Digital Photo Album',
    folder: 'Digital-Photo-Album',
    images: [
      '/Digital Photo Album/Digital-Photo-1.jpg',
      '/Digital Photo Album/Digital-Photo-2.jpg',
      '/Digital Photo Album/Digital-Photo-3.jpg',
      '/Digital Photo Album/Digital-Photo-4.jpg',
      '/Digital Photo Album/Digital-Photo-5.jpg',
      '/Digital Photo Album/Digital-Photo-6.jpg',
    ],
    previewImages: [
      '/Digital Photo Album/Digital-Photo-1.jpg',
      '/Digital Photo Album/Digital-Photo-2.jpg',
      '/Digital Photo Album/Digital-Photo-3.jpg',
      '/Digital Photo Album/Digital-Photo-4.jpg',
      '/Digital Photo Album/Digital-Photo-5.jpg',
      '/Digital Photo Album/Digital-Photo-6.jpg',
    ],
    imagesPerSheet: 4,
    pricePerSheet: 70,
  },
  {
    _id: 'matte',
    id: 'matte',
    name: 'Matte Album',
    folder: 'Matte-Glossy-Album',
    images: [
      '/Matte  Glossy Album/Matte - Album - 1.jpg',
      '/Matte  Glossy Album/Matte - Album - 2.jpg',
      '/Matte  Glossy Album/Matte - Album - 3.jpg',
      '/Matte  Glossy Album/Matte - Album - 4.jpg',
    ],
    previewImages: [
      '/Matte  Glossy Album/Matte - Album - 1.jpg',
      '/Matte  Glossy Album/Matte - Album - 2.jpg',
      '/Matte  Glossy Album/Matte - Album - 3.jpg',
      '/Matte  Glossy Album/Matte - Album - 4.jpg',
    ],
    imagesPerSheet: 4,
    pricePerSheet: 80,
  },
  {
    _id: 'glossy',
    id: 'glossy',
    name: 'Glossy Album',
    folder: 'Matte-Glossy-Album',
    images: [
      '/Matte  Glossy Album/Matte - Album - 1.jpg',
      '/Matte  Glossy Album/Matte - Album - 2.jpg',
      '/Matte  Glossy Album/Matte - Album - 3.jpg',
      '/Matte  Glossy Album/Matte - Album - 4.jpg',
    ],
    previewImages: [
      '/Matte  Glossy Album/Matte - Album - 1.jpg',
      '/Matte  Glossy Album/Matte - Album - 2.jpg',
      '/Matte  Glossy Album/Matte - Album - 3.jpg',
      '/Matte  Glossy Album/Matte - Album - 4.jpg',
    ],
    imagesPerSheet: 4,
    pricePerSheet: 75,
  },
  {
    _id: 'canvera',
    id: 'canvera',
    name: 'Canvera Album',
    folder: 'Canvera-Album',
    images: [
      '/Canvera Album/Canvera Album - 1.jpg',
      '/Canvera Album/Canvera Album - 2.jpg',
      '/Canvera Album/Canvera Album - 3.jpg',
    ],
    previewImages: [
      '/Canvera Album/Canvera Album - 1.jpg',
      '/Canvera Album/Canvera Album - 2.jpg',
      '/Canvera Album/Canvera Album - 3.jpg',
    ],
    imagesPerSheet: 3,
    pricePerSheet: 120,
  },
  {
    _id: 'mini',
    id: 'mini',
    name: 'Mini Album',
    folder: 'Mini-Album-Pocket-Album',
    images: [
      '/Mini Album  Pocket Album/Mini-Album - 1.jpg',
      '/Mini Album  Pocket Album/Mini-Album - 2.jpg',
      '/Mini Album  Pocket Album/Mini-Album - 3.jpg',
      '/Mini Album  Pocket Album/Mini-Album - 4.jpg',
      '/Mini Album  Pocket Album/Mini-Album - 5.jpg',
      '/Mini Album  Pocket Album/Mini-Album - 6.jpg',
    ],
    previewImages: [
      '/Mini Album  Pocket Album/Mini-Album - 1.jpg',
      '/Mini Album  Pocket Album/Mini-Album - 2.jpg',
      '/Mini Album  Pocket Album/Mini-Album - 3.jpg',
      '/Mini Album  Pocket Album/Mini-Album - 4.jpg',
      '/Mini Album  Pocket Album/Mini-Album - 5.jpg',
      '/Mini Album  Pocket Album/Mini-Album - 6.jpg',
    ],
    imagesPerSheet: 2,
    pricePerSheet: 30,
  },
  {
    _id: 'flush',
    id: 'flush',
    name: 'Flush Mount Album',
    folder: 'Flush-Mount-Album',
    images: [
      '/Flush Mount Album/Flush Mount Album -1.jpg',
      '/Flush Mount Album/Flush Mount Album -2.jpg',
      '/Flush Mount Album/Flush Mount Album -3.jpg',
      '/Flush Mount Album/Flush Mount Album -4.jpg',
      '/Flush Mount Album/Flush Mount Album -5.jpg',
      '/Flush Mount Album/Flush Mount Album -6.jpg',
    ],
    previewImages: [
      '/Flush Mount Album/Flush Mount Album -1.jpg',
      '/Flush Mount Album/Flush Mount Album -2.jpg',
      '/Flush Mount Album/Flush Mount Album -3.jpg',
      '/Flush Mount Album/Flush Mount Album -4.jpg',
      '/Flush Mount Album/Flush Mount Album -5.jpg',
      '/Flush Mount Album/Flush Mount Album -6.jpg',
    ],
    imagesPerSheet: 2,
    pricePerSheet: 150,
  },
];

const toSafeImageSrc = (imagePath?: string): string => {
  if (!imagePath) return '';
  return imagePath.startsWith('http') ? imagePath : encodeURI(imagePath);
};

const getAlbumFallbackImage = (album?: AlbumConfig | null): string => {
  const albumImages = Array.isArray(album?.images) ? album.images : [];
  return albumImages.length > 0 ? albumImages[0] : '';
};

interface AlbumPreviewCardProps {
  album: AlbumConfig;
  isSelected: boolean;
  onSelect: (album: AlbumConfig) => void;
  onOpenPreview: (album: AlbumConfig, index: number) => void;
}

const AlbumPreviewCard: React.FC<AlbumPreviewCardProps> = ({
  album,
  isSelected,
  onSelect,
  onOpenPreview,
}) => {
  const previews = (album.images || []).slice(0, 6);
  const [previewIndex, setPreviewIndex] = useState<number>(0);

  useEffect(() => {
    if (previews.length <= 1) return undefined;
    const timer = window.setInterval(() => {
      setPreviewIndex((prev) => (prev + 1) % previews.length);
    }, 2200);
    return () => window.clearInterval(timer);
  }, [previews.length]);

  const goNext = (event: React.MouseEvent) => {
    event.stopPropagation();
    if (!previews.length) return;
    setPreviewIndex((prev) => (prev + 1) % previews.length);
  };

  const goPrevious = (event: React.MouseEvent) => {
    event.stopPropagation();
    if (!previews.length) return;
    setPreviewIndex((prev) => (prev - 1 + previews.length) % previews.length);
  };

  return (
    <button
      type="button"
      onClick={() => {
        onSelect(album);
        onOpenPreview(album, previewIndex);
      }}
      className={`ac-album-card ${isSelected ? 'ac-album-card-selected' : ''}`}
    >
      <div className="ac-album-preview-wrap">
        {previews.length ? (
          <img
            src={toSafeImageSrc(previews[previewIndex])}
            alt={`${album.name} preview`}
            className="ac-album-preview-image"
            onError={(event) => {
              const fallback = getAlbumFallbackImage(album);
              if (fallback && event.currentTarget.src !== toSafeImageSrc(fallback)) {
                event.currentTarget.src = toSafeImageSrc(fallback);
              } else {
                event.currentTarget.src = '/dp.png';
              }
            }}
          />
        ) : (
          <div className="ac-preview-fallback">No preview available</div>
        )}
        <div className="ac-preview-gradient" />

        <button
          type="button"
          onClick={goPrevious}
          className="ac-slider-btn ac-slider-btn-left"
          aria-label="Previous preview"
        >
          ‹
        </button>
        <button
          type="button"
          onClick={goNext}
          className="ac-slider-btn ac-slider-btn-right"
          aria-label="Next preview"
        >
          ›
        </button>
      </div>
      <div className="ac-card-body">
        <h3 className="ac-card-title">{album.name}</h3>
        <div className="ac-chip-row">
          <span className="ac-chip">{album.imagesPerSheet} images/sheet</span>
          <span className="ac-chip ac-chip-price">Rs {album.pricePerSheet}/sheet</span>
        </div>
      </div>
    </button>
  );
};

const AlbumCreation: React.FC = () => {
  const navigate = useNavigate();
  const [albums] = useState<AlbumConfig[]>(STATIC_ALBUMS);
  const [selectedAlbum, setSelectedAlbum] = useState<AlbumConfig | null>(STATIC_ALBUMS[0] || null);
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFileItem[]>([]);
  const [dragging, setDragging] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [orderResult, setOrderResult] = useState<OrderResult | null>(null);
  const [previewModal, setPreviewModal] = useState<{
    album: AlbumConfig | null;
    currentIndex: number;
  }>({ album: null, currentIndex: 0 });
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => {
    uploadedFiles.forEach((file) => {
      if (file.previewUrl) {
        URL.revokeObjectURL(file.previewUrl);
      }
    });
  }, [uploadedFiles]);

  const addFiles = (fileList: FileList | null) => {
    const allIncoming = Array.from(fileList || []);
    const incoming = allIncoming.filter((file) => {
      if ((file.type || '').startsWith('image/')) return true;
      const name = String(file.name || '').toLowerCase();
      return IMAGE_EXTENSIONS.some((extension) => name.endsWith(extension));
    });

    if (!incoming.length) {
      if (allIncoming.length > 0) {
        setError('Only image files are allowed (jpg, png, webp, heic, etc).');
      }
      return;
    }

    setUploadedFiles((prev) => {
      const remainingSlots = MAX_IMAGES - prev.length;
      if (remainingSlots <= 0) {
        setError(`You can upload up to ${MAX_IMAGES} images only.`);
        return prev;
      }

      const nextFiles: UploadedFileItem[] = incoming.slice(0, remainingSlots).map((file) => ({
        id: `${file.name}-${file.size}-${Date.now()}-${Math.random()}`,
        file,
        previewUrl: URL.createObjectURL(file),
      }));
      return [...prev, ...nextFiles];
    });
    setError('');
  };

  const onFileInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    addFiles(event.target.files);
    event.target.value = '';
  };

  const removeImage = (id: string) => {
    setUploadedFiles((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target?.previewUrl) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((item) => item.id !== id);
    });
  };

  const calculation = useMemo(() => {
    if (!selectedAlbum) return null;
    const totalImages = uploadedFiles.length;
    const sheets = totalImages > 0 ? Math.ceil(totalImages / selectedAlbum.imagesPerSheet) : 0;
    const totalPrice = sheets * selectedAlbum.pricePerSheet;
    return {
      totalImages,
      sheets,
      totalPrice,
      imagesPerSheet: selectedAlbum.imagesPerSheet,
      pricePerSheet: selectedAlbum.pricePerSheet,
    };
  }, [selectedAlbum, uploadedFiles.length]);

  const placeOrder = async () => {
    if (!selectedAlbum) {
      setError('Please select an album.');
      return;
    }
    if (!calculation || calculation.totalImages === 0) {
      setError('Please upload at least one image before placing order.');
      return;
    }

    try {
      setSubmitting(true);
      setError('');
      setOrderResult(null);
      const payload = {
        albumType: selectedAlbum.name,
        totalImages: calculation.totalImages,
        sheets: calculation.sheets,
        totalPrice: calculation.totalPrice,
      };
      const response = await fetch('/api/order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const responseData = await response.json();
      if (!response.ok) {
        throw new Error(responseData.message || 'Failed to place order.');
      }
      setOrderResult(responseData);
    } catch (requestError: any) {
      setError(requestError.message || 'Something went wrong while placing order.');
    } finally {
      setSubmitting(false);
    }
  };

  const openPreviewModal = (album: AlbumConfig, initialIndex: number = 0) => {
    setPreviewModal({ album, currentIndex: initialIndex });
  };

  const closePreviewModal = () => {
    setPreviewModal({ album: null, currentIndex: 0 });
  };

  const moveModalSlide = (direction: number) => {
    if (!previewModal.album) return;
    const images = previewModal.album.images || [];
    if (!images.length) return;

    setPreviewModal((prev) => ({
      ...prev,
      currentIndex: (prev.currentIndex + direction + images.length) % images.length,
    }));
  };

  return (
    <div className="ac-container">
      <div className="ac-hero">
        <p className="ac-kicker">Studio Service</p>
        <h1 className="ac-page-title">Album Creation</h1>
        <p className="ac-hero-text">
          Select an album style, upload up to 1000 photos, and get instant sheet + pricing calculation.
        </p>
        <button
          type="button"
          onClick={() => navigate('/studio/photo-album')}
          className="ac-back-btn"
        >
          Back to Photo & Album Services
        </button>
      </div>

      {error ? <div className="ac-error-box">{error}</div> : null}

      <section className="ac-section">
        <div className="ac-section-header">
          <h2>1. Choose Album Type</h2>
        </div>
        <div className="ac-album-grid">
          {albums.map((album) => (
            <AlbumPreviewCard
              key={album._id}
              album={album}
              isSelected={selectedAlbum?._id === album._id}
              onSelect={setSelectedAlbum}
              onOpenPreview={openPreviewModal}
            />
          ))}
        </div>
      </section>

      {selectedAlbum ? (
        <section className="ac-panel">
          <h2>2. Album Details</h2>
          <div className="ac-stats-grid ac-three-col">
            <div className="ac-stat-card">
              <p className="ac-stat-label">Album Name</p>
              <p className="ac-stat-value">{selectedAlbum.name}</p>
            </div>
            <div className="ac-stat-card">
              <p className="ac-stat-label">Images Per Sheet</p>
              <p className="ac-stat-value">{selectedAlbum.imagesPerSheet}</p>
            </div>
            <div className="ac-stat-card">
              <p className="ac-stat-label">Price Per Sheet</p>
              <p className="ac-stat-value">Rs {selectedAlbum.pricePerSheet}</p>
            </div>
          </div>
        </section>
      ) : null}

      <section className="ac-section">
        <h2>3. Upload Images</h2>
        <div
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            addFiles(event.dataTransfer.files);
          }}
          className={`ac-upload-zone ${dragging ? 'ac-upload-zone-active' : ''}`}
        >
          <p className="ac-upload-title">Drag and drop your images here</p>
          <p className="ac-upload-subtitle">or use the button below (max {MAX_IMAGES} images)</p>
          <button
            type="button"
            className="ac-upload-btn"
            onClick={() => fileInputRef.current?.click()}
          >
            Upload Images
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,.heic,.heif"
            multiple
            onChange={onFileInputChange}
            className="ac-hidden-input"
          />
          <div className="ac-upload-count">
            Uploaded: <span className="ac-upload-badge">{uploadedFiles.length}</span>
          </div>
        </div>

        {uploadedFiles.length > 0 ? (
          <div className="ac-preview-grid">
            {uploadedFiles.map((item) => (
              <div key={item.id} className="ac-preview-item">
                <img src={item.previewUrl} alt={item.file.name} className="ac-preview-thumb" />
                <button
                  type="button"
                  onClick={() => removeImage(item.id)}
                  className="ac-remove-btn"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        ) : null}
      </section>

      {calculation && selectedAlbum ? (
        <section className="ac-panel">
          <h2>4. Live Calculation</h2>
          <div className="ac-stats-grid ac-five-col">
            <div className="ac-stat-card">
              <p className="ac-stat-label">Total Images</p>
              <p className="ac-stat-value">{calculation.totalImages}</p>
            </div>
            <div className="ac-stat-card">
              <p className="ac-stat-label">Images/Sheet</p>
              <p className="ac-stat-value">{calculation.imagesPerSheet}</p>
            </div>
            <div className="ac-stat-card">
              <p className="ac-stat-label">Sheets</p>
              <p className="ac-stat-value">{calculation.sheets}</p>
            </div>
            <div className="ac-stat-card">
              <p className="ac-stat-label">Price/Sheet</p>
              <p className="ac-stat-value">Rs {calculation.pricePerSheet}</p>
            </div>
            <div className="ac-stat-card ac-total-card">
              <p className="ac-stat-label">Total Price</p>
              <p className="ac-stat-value">Rs {calculation.totalPrice}</p>
            </div>
          </div>
        </section>
      ) : null}

      <section className="ac-footer-section">
        <button
          type="button"
          onClick={placeOrder}
          disabled={submitting || !calculation || calculation.totalImages === 0}
          className="ac-place-order-btn"
        >
          {submitting ? 'Placing Order...' : 'Place Order'}
        </button>
        {orderResult ? (
          <div className="ac-success-box">
            Order calculation generated successfully: {orderResult.albumType} |{' '}
            {orderResult.totalImages} images | {orderResult.sheets} sheets | Rs{' '}
            {orderResult.totalPrice}
          </div>
        ) : null}
      </section>

      {previewModal.album ? (
        <div className="ac-modal-overlay" onClick={closePreviewModal}>
          <div className="ac-modal-content" onClick={(event) => event.stopPropagation()}>
            <button type="button" className="ac-modal-close" onClick={closePreviewModal}>
              ×
            </button>
            <h3 className="ac-modal-title">{previewModal.album.name}</h3>

            <div className="ac-modal-slider">
              <button
                type="button"
                className="ac-slider-btn ac-slider-btn-left"
                onClick={() => moveModalSlide(-1)}
              >
                ‹
              </button>
              <img
                src={toSafeImageSrc(
                  (previewModal.album.images || [])[previewModal.currentIndex]
                )}
                alt={`${previewModal.album.name} preview`}
                className="ac-modal-image"
                onError={(event) => {
                  const fallback = getAlbumFallbackImage(previewModal.album);
                  if (fallback && event.currentTarget.src !== toSafeImageSrc(fallback)) {
                    event.currentTarget.src = toSafeImageSrc(fallback);
                  } else {
                    event.currentTarget.src = '/dp.png';
                  }
                }}
              />
              <button
                type="button"
                className="ac-slider-btn ac-slider-btn-right"
                onClick={() => moveModalSlide(1)}
              >
                ›
              </button>
            </div>

            <div className="ac-modal-thumbs">
              {(previewModal.album.images || []).map((img, index) => (
                <button
                  type="button"
                  key={`${img}-${index}`}
                  className={`ac-modal-thumb-btn ${
                    index === previewModal.currentIndex ? 'active' : ''
                  }`}
                  onClick={() =>
                    setPreviewModal((prev) => ({ ...prev, currentIndex: index }))
                  }
                >
                  <img
                    src={toSafeImageSrc(img)}
                    alt={`${previewModal.album?.name || 'album'} ${index + 1}`}
                    className="ac-modal-thumb-img"
                    onError={(event) => {
                      const fallback = getAlbumFallbackImage(previewModal.album);
                      if (fallback && event.currentTarget.src !== toSafeImageSrc(fallback)) {
                        event.currentTarget.src = toSafeImageSrc(fallback);
                      } else {
                        event.currentTarget.src = '/dp.png';
                      }
                    }}
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default AlbumCreation;
