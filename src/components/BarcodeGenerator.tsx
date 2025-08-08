import React, { useState, useRef } from 'react';
import { FileText, Download, BarChart3 } from 'lucide-react';
import jsPDF from 'jspdf';
import JsBarcode from 'jsbarcode';

interface FormData {
  head: string;
  year: string;
  initialRange: number;
  rangeEnd: number;
  itemsPerPage: number;
}

const BarcodeGenerator: React.FC = () => {
  const [formData, setFormData] = useState<FormData>({
    head: 'UPN164',
    year: new Date().getFullYear().toString(),
    initialRange: 14000,
    rangeEnd: 14207,
    itemsPerPage: 52
  });
  
  const [isGenerating, setIsGenerating] = useState(false);
  const [errors, setErrors] = useState<Partial<FormData>>({});
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const validateForm = (): boolean => {
    const newErrors: Partial<FormData> = {};

    if (formData.initialRange >= formData.rangeEnd) {
      newErrors.rangeEnd = 'El rango final debe ser mayor al inicial';
    }

    if (formData.initialRange < 0) {
      newErrors.initialRange = 'El rango inicial debe ser positivo';
    }

    if (formData.itemsPerPage < 1 || formData.itemsPerPage > 100) {
      newErrors.itemsPerPage = 'Items por página debe estar entre 1 y 100';
    }

    if (formData.year && (parseInt(formData.year) < 1900 || parseInt(formData.year) > 2100)) {
      newErrors.year = 'Año debe estar entre 1900 y 2100';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const generateBarcode = (text: string): string => {
    const canvas = document.createElement('canvas');
    JsBarcode(canvas, text, {
      format: 'CODE128',
      width: 1,
      height: 50,
      displayValue: false,
      margin: 5,
      background: "#FFFFFF",
      lineColor: "#000000",
      textAlign: "center",
      textPosition: "center"
    });
    return canvas.toDataURL();
  };

  const generateCodes = (): string[] => {
    const codes: string[] = [];
    const { head, year, initialRange, rangeEnd } = formData;
    
    for (let i = initialRange; i <= rangeEnd; i++) {
      let code = '';
      if (head) code += head;
      if (year) code += (head ? '-' : '') + year;
      code += (head || year ? '-' : '') + i.toString();
      codes.push(code);
    }
    
    return codes;
  };

  const generatePDF = async () => {
    if (!validateForm()) return;

    setIsGenerating(true);
    
    try {
      const codes = generateCodes();
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 20;
      const columnWidth = (pageWidth - margin * 2) / 2;
      const itemHeight = 10;
      const itemWidth = columnWidth - 2; // Espacio para las líneas
      
      let currentPage = 1;
      let yPosition = margin;
      
      // Configurar fuente
      pdf.setFontSize(8);
      
      // Configurar líneas de corte
      pdf.setDrawColor(0, 0, 0); // Color negro
      pdf.setLineWidth(0.1); // Línea delgada
      
      for (let i = 0; i < codes.length; i++) {
        const code = codes[i];
        const column = i % 2;
        const row = Math.floor((i % formData.itemsPerPage) / 2);
        
        // Nueva página si es necesario
        if (i > 0 && i % formData.itemsPerPage === 0) {
          pdf.addPage();
          currentPage++;
          yPosition = margin;
        }
        
        const xPosition = margin + (column * columnWidth);
        const currentY = margin + (row * itemHeight);
        
        // Dibujar rectángulo de corte alrededor del elemento
        pdf.rect(xPosition, currentY - 1, itemWidth, itemHeight);
        
        // Generar código de barras
        const barcodeDataUrl = generateBarcode(code);
        
        // Agregar texto del código
        pdf.text(code, xPosition + 2, currentY + 5);
        
        // Agregar código de barras
        try {
          pdf.addImage(barcodeDataUrl, 'PNG', xPosition + 35, currentY + 1, 35, 6);
        } catch (error) {
          console.warn('Error adding barcode image:', error);
        }
      }
      
      // Descargar PDF
      const totalCodes = codes.length;
      const filename = `codigos_${formData.head || 'codes'}_${formData.initialRange}-${formData.rangeEnd}.pdf`;
      pdf.save(filename);
      
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Error al generar el PDF. Por favor, intenta nuevamente.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleInputChange = (field: keyof FormData, value: string | number) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
    
    // Limpiar error del campo cuando el usuario empiece a escribir
    if (errors[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: undefined
      }));
    }
  };

  const totalCodes = Math.max(0, formData.rangeEnd - formData.initialRange + 1);
  const totalPages = Math.ceil(totalCodes / formData.itemsPerPage);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-2xl shadow-xl p-8">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="flex items-center justify-center mb-4">
              <BarChart3 className="w-12 h-12 text-indigo-600 mr-3" />
              <h1 className="text-3xl font-bold text-gray-800">
                Generador de Códigos de Barras
              </h1>
            </div>
            <p className="text-gray-600">
              Genera documentos PDF con códigos de barras organizados en matriz
            </p>
          </div>

          {/* Form */}
          <div className="space-y-6">
            {/* Head */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                HEAD (Prefijo)
              </label>
              <input
                type="text"
                value={formData.head}
                onChange={(e) => handleInputChange('head', e.target.value)}
                placeholder="UPN164"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
              />
            </div>

            {/* Year */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                AÑO
              </label>
              <input
                type="number"
                value={formData.year}
                onChange={(e) => handleInputChange('year', e.target.value)}
                placeholder="2025"
                min="1900"
                max="2100"
                className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all ${
                  errors.year ? 'border-red-500' : 'border-gray-300'
                }`}
              />
              {errors.year && (
                <p className="text-red-500 text-sm mt-1">{errors.year}</p>
              )}
            </div>

            {/* Range inputs */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  RANGO INICIAL
                </label>
                <input
                  type="number"
                  value={formData.initialRange}
                  onChange={(e) => handleInputChange('initialRange', parseInt(e.target.value) || 0)}
                  min="0"
                  className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all ${
                    errors.initialRange ? 'border-red-500' : 'border-gray-300'
                  }`}
                />
                {errors.initialRange && (
                  <p className="text-red-500 text-sm mt-1">{errors.initialRange}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  RANGO FINAL
                </label>
                <input
                  type="number"
                  value={formData.rangeEnd}
                  onChange={(e) => handleInputChange('rangeEnd', parseInt(e.target.value) || 0)}
                  min="1"
                  className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all ${
                    errors.rangeEnd ? 'border-red-500' : 'border-gray-300'
                  }`}
                />
                {errors.rangeEnd && (
                  <p className="text-red-500 text-sm mt-1">{errors.rangeEnd}</p>
                )}
              </div>
            </div>

            {/* Items per page */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                ELEMENTOS POR PÁGINA
              </label>
              <input
                type="number"
                value={formData.itemsPerPage}
                onChange={(e) => handleInputChange('itemsPerPage', parseInt(e.target.value) || 20)}
                min="1"
                max="100"
                className={`w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all ${
                  errors.itemsPerPage ? 'border-red-500' : 'border-gray-300'
                }`}
              />
              {errors.itemsPerPage && (
                <p className="text-red-500 text-sm mt-1">{errors.itemsPerPage}</p>
              )}
            </div>

            {/* Summary */}
            <div className="bg-gray-50 rounded-lg p-4">
              <h3 className="font-semibold text-gray-700 mb-2">Resumen:</h3>
              <div className="grid grid-cols-2 gap-4 text-sm text-gray-600">
                <div>
                  <span className="font-medium">Total de códigos:</span> {totalCodes}
                </div>
                <div>
                  <span className="font-medium">Páginas estimadas:</span> {totalPages}
                </div>
                <div className="col-span-2">
                  <span className="font-medium">Formato de ejemplo:</span>{' '}
                  <code className="bg-white px-2 py-1 rounded text-indigo-600">
                    {formData.head && formData.head}
                    {formData.year && (formData.head ? '-' : '') + formData.year}
                    {(formData.head || formData.year ? '-' : '') + formData.initialRange}
                  </code>
                </div>
              </div>
            </div>

            {/* Generate button */}
            <button
              onClick={generatePDF}
              disabled={isGenerating || totalCodes <= 0}
              className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-400 text-white font-semibold py-4 px-6 rounded-lg transition-all duration-200 flex items-center justify-center space-x-2 shadow-lg hover:shadow-xl"
            >
              {isGenerating ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  <span>Generando PDF...</span>
                </>
              ) : (
                <>
                  <Download className="w-5 h-5" />
                  <span>GENERAR CÓDIGOS</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Hidden canvas for barcode generation */}
        <canvas ref={canvasRef} style={{ display: 'none' }} />
      </div>
    </div>
  );
};

export default BarcodeGenerator;