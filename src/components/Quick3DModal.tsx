import React, { useState } from 'react';
import { ArrowRight, MessageCircle, ShoppingBag, X } from 'lucide-react';
import { CatalogProduct, MatEndShape } from '../data/catalog';
import { useApp } from '../context/AppContext';
import { Product3DViewer } from './Product3DViewer';
import { buildProductOrderMessage, buildWhatsAppUrl } from '../utils/whatsapp';

interface Quick3DModalProps {
  product: CatalogProduct | null;
  initialColorHex: string;
  initialEndShape?: MatEndShape;
  onClose: () => void;
  onOpenDetail: (product: CatalogProduct, colorHex: string, endShape?: MatEndShape) => void;
}

export const Quick3DModal: React.FC<Quick3DModalProps> = ({
  product,
  initialColorHex,
  initialEndShape = 'rect',
  onClose,
  onOpenDetail,
}) => {
  const { addToCart } = useApp();
  const [colorHex, setColorHex] = useState(initialColorHex);
  const [endShape, setEndShape] = useState<MatEndShape>(initialEndShape);

  React.useEffect(() => {
    setColorHex(initialColorHex);
    setEndShape(initialEndShape);
  }, [initialColorHex, initialEndShape, product?.id]);

  if (!product) return null;

  const activeColorName =
    product.colors.find((c) => c.hex.toLowerCase() === colorHex.toLowerCase())?.name || 'Standart';

  return (
    <div className="fixed inset-0 z-50 bg-[#1C1917]/55 flex items-center justify-center p-3 sm:p-6">
      <div className="bg-[#FAF8F5] border border-[#1C1917]/10 rounded-xl w-full max-w-4xl overflow-hidden shadow-2xl">
        <div className="px-5 py-3.5 bg-white border-b border-[#1C1917]/10 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[11px] text-[#31254D] font-medium">{product.categoryLabel}</p>
            <h3 className="font-display text-xl sm:text-2xl font-semibold text-[#1C1917] truncate">
              {product.name}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-[#57534E] hover:text-[#1C1917] cursor-pointer"
            aria-label="Kapat"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-4">
          <Product3DViewer
            product={product}
            selectedColorHex={colorHex}
            endShape={product.supportsOvalEnds ? endShape : 'rect'}
            onSelectColor={setColorHex}
            heightClass="h-[360px] sm:h-[440px]"
          />

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="space-y-2 max-w-md">
              <p className="text-xs text-[#57534E]">{product.description}</p>
              {product.supportsOvalEnds && (
                <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-white border border-[#1C1917]/10">
                  <button
                    type="button"
                    onClick={() => setEndShape('rect')}
                    className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                      endShape === 'rect'
                        ? 'bg-[#31254D] text-white'
                        : 'text-[#57534E] hover:text-[#1C1917]'
                    }`}
                  >
                    Dikdörtgen
                  </button>
                  <button
                    type="button"
                    onClick={() => setEndShape('oval')}
                    className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                      endShape === 'oval'
                        ? 'bg-[#31254D] text-white'
                        : 'text-[#57534E] hover:text-[#1C1917]'
                    }`}
                  >
                    Oval Uçlu
                  </button>
                </div>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <a
                href={buildWhatsAppUrl(
                  buildProductOrderMessage({
                    productName: product.name,
                    quantity: 1,
                    color: activeColorName,
                    endShape: product.supportsOvalEnds ? endShape : undefined,
                  })
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#166534] hover:bg-[#14532D] text-white text-xs font-semibold rounded-lg"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                WhatsApp’tan Sipariş Ver
              </a>
              <button
                type="button"
                onClick={() =>
                  addToCart(
                    product,
                    1,
                    activeColorName,
                    false,
                    product.supportsOvalEnds ? endShape : undefined
                  )
                }
                className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#31254D] hover:bg-[#23193B] text-white text-xs font-medium rounded-lg cursor-pointer"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                Sepete Ekle
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenDetail(
                    product,
                    colorHex,
                    product.supportsOvalEnds ? endShape : undefined
                  );
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-[#1C1917]/15 bg-white hover:bg-[#F3EFEA] text-xs font-medium text-[#1C1917] rounded-lg cursor-pointer"
              >
                Ürün Sayfasına Git
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
