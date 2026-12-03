'use client';

import React, { useState } from 'react';
import {
  Lock,
  Unlock,
  RotateCcw,
  AlertCircle,
  CheckCircle2,
  Layers,
  Download,
  Upload,
  RotateCw,
  Wand2,
} from 'lucide-react';
import {
  BARCODE_FORMATS,
  FORMAT_MAP,
  LABEL_FONTS,
  tryAutoFixValue,
  validateBarcodeInput,
} from '@/lib/barcode/formats';
import {
  BarcodeFormat,
  DimensionPreset,
  DimensionUnit,
  LabelConfig,
  LabelFontId,
  QrErrorCorrection,
  QrEyeStyle,
  QrModuleStyle,
  QrPayloadType,
  TextAlignment,
  TextPlacement,
} from '@/lib/barcode/types';
import {
  convertUnit,
  DIMENSION_PRESETS,
  formatDimValue,
  toPixels,
  UNIT_MAX,
  UNIT_MIN,
  UNIT_STEP,
} from '@/lib/barcode/units';

export type InspectorTab = 'format' | 'size' | 'text' | 'style';

interface InspectorPanelProps {
  activeTab: InspectorTab;
  onTabChange: (tab: InspectorTab) => void;
  config: LabelConfig;
  onChangeConfig: (updater: (prev: LabelConfig) => LabelConfig) => void;
  onChangeFormat: (format: BarcodeFormat) => void;
  inputMode: 'single' | 'batch';
  onChangeInputMode: (mode: 'single' | 'batch') => void;
  singleValue: string;
  onChangeSingleValue: (val: string) => void;
  batchCount: number;
  batchValidCount?: number;
  onJumpToBatch: () => void;
  onApplyPreset: (preset: DimensionPreset) => void;
  onExportSettings: () => void;
  onImportSettingsFile: (file: File) => Promise<void>;
  onResetSettings: () => void;
  settingsFeedback: { type: 'success' | 'error'; message: string } | null;
}

const COLOR_SWATCHES = [
  { name: 'Ink Black', hex: '#000000' },
  { name: 'Deep Slate', hex: '#0F172A' },
  { name: 'Brand Vermilion', hex: '#C8340D' },
  { name: 'Forest Green', hex: '#15803D' },
  { name: 'Cobalt Blue', hex: '#1D4ED8' },
  { name: 'Charcoal', hex: '#374151' },
];

export default function InspectorPanel({
  activeTab,
  onTabChange,
  config,
  onChangeConfig,
  onChangeFormat,
  inputMode,
  onChangeInputMode,
  singleValue,
  onChangeSingleValue,
  batchCount,
  batchValidCount,
  onJumpToBatch,
  onApplyPreset,
  onExportSettings,
  onImportSettingsFile,
  onResetSettings,
  settingsFeedback,
}: InspectorPanelProps) {
  const settingsFileInputRef = React.useRef<HTMLInputElement | null>(null);
  const [qrBuilderType, setQrBuilderType] = useState<QrPayloadType>('raw');
  const [wifiSsid, setWifiSsid] = useState('Studio_Guest');
  const [wifiPassword, setWifiPassword] = useState('labelpress2026');
  const [wifiAuth, setWifiAuth] = useState<'WPA' | 'WEP' | 'nopass'>('WPA');

  const [vcardName, setVcardName] = useState('Alex Mercer');
  const [vcardOrg, setVcardOrg] = useState('LabelPress Studio');
  const [vcardPhone, setVcardPhone] = useState('+1-555-0148');
  const [vcardEmail, setVcardEmail] = useState('alex@labelpress.studio');

  const [emailTo, setEmailTo] = useState('orders@labelpress.studio');
  const [emailSubject, setEmailSubject] = useState('Order Inquiry');

  const formatSpec = FORMAT_MAP[config.format];
  const validation = validateBarcodeInput(config.format, singleValue);
  const autoFixValue = !validation.valid
    ? tryAutoFixValue(config.format, singleValue)
    : null;
  const pxW = toPixels(config.width, config.unit, config.dpi);
  const pxH = toPixels(config.height, config.unit, config.dpi);

  const twoDFormats = BARCODE_FORMATS.filter((f) => f.category === '2D');
  const oneDFormats = BARCODE_FORMATS.filter((f) => f.category === '1D');

  const applyWifiPayload = (ssid: string, pass: string, auth: 'WPA' | 'WEP' | 'nopass') => {
    const escapedSsid = ssid.replace(/([\\;,:"])/g, '\\$1');
    const escapedPass = pass.replace(/([\\;,:"])/g, '\\$1');
    const payload =
      auth === 'nopass'
        ? `WIFI:T:nopass;S:${escapedSsid};;`
        : `WIFI:T:${auth};S:${escapedSsid};P:${escapedPass};;`;
    onChangeSingleValue(payload);
  };

  const applyVcardPayload = (name: string, org: string, phone: string, email: string) => {
    const payload = [
      'BEGIN:VCARD',
      'VERSION:3.0',
      `FN:${name}`,
      org ? `ORG:${org}` : '',
      phone ? `TEL:${phone}` : '',
      email ? `EMAIL:${email}` : '',
      'END:VCARD',
    ]
      .filter(Boolean)
      .join('\n');
    onChangeSingleValue(payload);
  };

  const applyEmailPayload = (to: string, subject: string) => {
    const params = subject ? `?subject=${encodeURIComponent(subject)}` : '';
    onChangeSingleValue(`mailto:${to}${params}`);
  };

  const handleUnitSwitch = (nextUnit: DimensionUnit) => {
    if (nextUnit === config.unit) return;
    onChangeConfig((prev) => ({
      ...prev,
      unit: nextUnit,
      width: convertUnit(prev.width, prev.unit, nextUnit),
      height: convertUnit(prev.height, prev.unit, nextUnit),
      padding: convertUnit(prev.padding, prev.unit, nextUnit),
    }));
  };

  const handleWidthChange = (raw: string) => {
    const nextW = parseFloat(raw);
    if (Number.isNaN(nextW)) return;
    const clampedW = Math.max(0.1, Math.min(UNIT_MAX[config.unit] * 2, nextW));
    onChangeConfig((prev) => {
      if (prev.lockAspect && prev.width > 0) {
        const ratio = prev.height / prev.width;
        const precision = prev.unit === 'mm' ? 1 : 2;
        return {
          ...prev,
          width: clampedW,
          height: Number((clampedW * ratio).toFixed(precision)),
        };
      }
      return { ...prev, width: clampedW };
    });
  };

  const handleHeightChange = (raw: string) => {
    const nextH = parseFloat(raw);
    if (Number.isNaN(nextH)) return;
    const clampedH = Math.max(0.1, Math.min(UNIT_MAX[config.unit] * 2, nextH));
    onChangeConfig((prev) => {
      if (prev.lockAspect && prev.height > 0) {
        const ratio = prev.width / prev.height;
        const precision = prev.unit === 'mm' ? 1 : 2;
        return {
          ...prev,
          height: clampedH,
          width: Number((clampedH * ratio).toFixed(precision)),
        };
      }
      return { ...prev, height: clampedH };
    });
  };

  const tabs: { id: InspectorTab; label: string }[] = [
    { id: 'format', label: 'Format' },
    { id: 'size', label: 'Size & Unit' },
    { id: 'text', label: 'Typography' },
    { id: 'style', label: 'Styling' },
  ];

  return (
    <aside className="studio-card rounded-2xl flex flex-col overflow-hidden">
      {/* Segmented Inspector Tabs */}
      <div className="p-2.5 border-b border-slate-200/80 bg-gradient-to-b from-white to-slate-50/70">
        <div className="studio-track grid grid-cols-4 gap-1 p-1 rounded-xl">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className={`px-2 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap truncate transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 ${
                  active
                    ? 'studio-thumb text-slate-900'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Body */}
      <div className="p-5 space-y-5 overflow-y-auto max-h-[calc(100vh-11.5rem)]">
        {activeTab === 'format' && (
          <div className="space-y-5">
            {/* Format Picker */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="barcode-format-select"
                  className="text-xs font-semibold text-slate-700"
                >
                  Symbology Format
                </label>
                <span className="text-xs text-slate-500">
                  {formatSpec.category === '2D' ? '2D Matrix' : '1D Linear'}
                </span>
              </div>
              <select
                id="barcode-format-select"
                value={config.format}
                onChange={(e) => onChangeFormat(e.target.value as BarcodeFormat)}
                className="w-full h-10 px-3 text-sm font-medium text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-600 focus:border-brand-600"
              >
                <optgroup label="2D Matrix Codes">
                  {twoDFormats.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="1D Linear Barcodes">
                  {oneDFormats.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </optgroup>
              </select>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                {formatSpec.description} {formatSpec.characterRule}
              </p>
            </div>

            <div className="h-px bg-slate-200" />

            {/* Input Source Mode */}
            <div>
              <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                Data Source
              </span>
              <div className="grid grid-cols-2 gap-1 p-1 studio-track rounded-lg">
                <button
                  type="button"
                  onClick={() => onChangeInputMode('single')}
                  className={`py-1.5 px-3 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    inputMode === 'single'
                      ? 'studio-thumb text-slate-900'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Single Entry
                </button>
                <button
                  type="button"
                  onClick={() => onChangeInputMode('batch')}
                  className={`py-1.5 px-3 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    inputMode === 'batch'
                      ? 'studio-thumb text-slate-900'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Batch Queue ({batchCount})
                </button>
              </div>
            </div>

            {inputMode === 'single' ? (
              <div className="space-y-4">
                {config.format === 'qrcode' && (
                  <div>
                    <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                      QR Payload Template
                    </span>
                    <div className="grid grid-cols-4 gap-1 p-1 studio-track rounded-lg">
                      {(
                        [
                          { id: 'raw', label: 'Text/URL' },
                          { id: 'wifi', label: 'Wi-Fi' },
                          { id: 'vcard', label: 'vCard' },
                          { id: 'email', label: 'Email' },
                        ] as { id: QrPayloadType; label: string }[]
                      ).map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            setQrBuilderType(t.id);
                            if (t.id === 'wifi') {
                              applyWifiPayload(wifiSsid, wifiPassword, wifiAuth);
                            } else if (t.id === 'vcard') {
                              applyVcardPayload(
                                vcardName,
                                vcardOrg,
                                vcardPhone,
                                vcardEmail
                              );
                            } else if (t.id === 'email') {
                              applyEmailPayload(emailTo, emailSubject);
                            }
                          }}
                          className={`py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                            qrBuilderType === t.id
                              ? 'studio-thumb text-slate-900'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>

                    {qrBuilderType === 'wifi' && (
                      <div className="mt-3 space-y-2.5 p-3 bg-slate-50 border border-slate-200 rounded-lg">
                        <div>
                          <label className="block text-xs text-slate-600 mb-1">
                            Network Name (SSID)
                          </label>
                          <input
                            type="text"
                            value={wifiSsid}
                            onChange={(e) => {
                              setWifiSsid(e.target.value);
                              applyWifiPayload(e.target.value, wifiPassword, wifiAuth);
                            }}
                            className="w-full h-9 px-2.5 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand-600"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-xs text-slate-600 mb-1">
                              Security
                            </label>
                            <select
                              value={wifiAuth}
                              onChange={(e) => {
                                const auth = e.target.value as 'WPA' | 'WEP' | 'nopass';
                                setWifiAuth(auth);
                                applyWifiPayload(wifiSsid, wifiPassword, auth);
                              }}
                              className="w-full h-9 px-2 text-xs bg-white border border-slate-300 rounded-md"
                            >
                              <option value="WPA">WPA / WPA2</option>
                              <option value="WEP">WEP</option>
                              <option value="nopass">Open</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs text-slate-600 mb-1">
                              Password
                            </label>
                            <input
                              type="text"
                              disabled={wifiAuth === 'nopass'}
                              value={wifiPassword}
                              onChange={(e) => {
                                setWifiPassword(e.target.value);
                                applyWifiPayload(wifiSsid, e.target.value, wifiAuth);
                              }}
                              className="w-full h-9 px-2.5 text-sm bg-white border border-slate-300 rounded-md disabled:bg-slate-100"
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {qrBuilderType === 'vcard' && (
                      <div className="mt-3 space-y-2 p-3 bg-slate-50 border border-slate-200 rounded-lg">
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="text"
                            placeholder="Full name"
                            value={vcardName}
                            onChange={(e) => {
                              setVcardName(e.target.value);
                              applyVcardPayload(
                                e.target.value,
                                vcardOrg,
                                vcardPhone,
                                vcardEmail
                              );
                            }}
                            className="h-9 px-2.5 text-xs bg-white border border-slate-300 rounded-md"
                          />
                          <input
                            type="text"
                            placeholder="Organization"
                            value={vcardOrg}
                            onChange={(e) => {
                              setVcardOrg(e.target.value);
                              applyVcardPayload(
                                vcardName,
                                e.target.value,
                                vcardPhone,
                                vcardEmail
                              );
                            }}
                            className="h-9 px-2.5 text-xs bg-white border border-slate-300 rounded-md"
                          />
                          <input
                            type="text"
                            placeholder="Phone"
                            value={vcardPhone}
                            onChange={(e) => {
                              setVcardPhone(e.target.value);
                              applyVcardPayload(
                                vcardName,
                                vcardOrg,
                                e.target.value,
                                vcardEmail
                              );
                            }}
                            className="h-9 px-2.5 text-xs bg-white border border-slate-300 rounded-md"
                          />
                          <input
                            type="email"
                            placeholder="Email"
                            value={vcardEmail}
                            onChange={(e) => {
                              setVcardEmail(e.target.value);
                              applyVcardPayload(
                                vcardName,
                                vcardOrg,
                                vcardPhone,
                                e.target.value
                              );
                            }}
                            className="h-9 px-2.5 text-xs bg-white border border-slate-300 rounded-md"
                          />
                        </div>
                      </div>
                    )}

                    {qrBuilderType === 'email' && (
                      <div className="mt-3 space-y-2 p-3 bg-slate-50 border border-slate-200 rounded-lg">
                        <input
                          type="email"
                          placeholder="Recipient email"
                          value={emailTo}
                          onChange={(e) => {
                            setEmailTo(e.target.value);
                            applyEmailPayload(e.target.value, emailSubject);
                          }}
                          className="w-full h-9 px-2.5 text-xs bg-white border border-slate-300 rounded-md"
                        />
                        <input
                          type="text"
                          placeholder="Subject line"
                          value={emailSubject}
                          onChange={(e) => {
                            setEmailSubject(e.target.value);
                            applyEmailPayload(emailTo, e.target.value);
                          }}
                          className="w-full h-9 px-2.5 text-xs bg-white border border-slate-300 rounded-md"
                        />
                      </div>
                    )}
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="single-payload-input"
                      className="text-xs font-semibold text-slate-700"
                    >
                      Encoded Data
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setQrBuilderType('raw');
                        onChangeSingleValue(formatSpec.sampleValue);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-medium text-brand-600 hover:text-brand-700 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" aria-hidden="true" />
                      <span>Sample</span>
                    </button>
                  </div>
                  <textarea
                    id="single-payload-input"
                    rows={formatSpec.category === '2D' ? 3 : 2}
                    value={singleValue}
                    onChange={(e) => {
                      if (qrBuilderType !== 'raw') {
                        setQrBuilderType('raw');
                      }
                      onChangeSingleValue(e.target.value);
                    }}
                    placeholder={formatSpec.sampleValue}
                    className={`w-full px-3 py-2 text-sm font-mono bg-white border rounded-lg focus:outline-none focus:ring-2 ${
                      validation.valid
                        ? 'border-slate-300 focus:ring-brand-600 focus:border-brand-600'
                        : 'border-red-400 focus:ring-red-500 focus:border-red-500'
                    }`}
                  />
                  <div className="mt-1.5 flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {validation.valid ? (
                        <>
                          <CheckCircle2
                            className="w-3.5 h-3.5 text-emerald-600 shrink-0"
                            aria-hidden="true"
                          />
                          <span className="text-emerald-700 font-medium truncate">
                            Valid {formatSpec.shortName} payload
                            {validation.normalized !== singleValue.trim()
                              ? ` (${validation.normalized})`
                              : ''}
                          </span>
                        </>
                      ) : (
                        <>
                          <AlertCircle
                            className="w-3.5 h-3.5 text-red-600 shrink-0"
                            aria-hidden="true"
                          />
                          <span className="text-red-700 font-medium">
                            {validation.error}
                          </span>
                        </>
                      )}
                    </div>
                    {!validation.valid && autoFixValue && (
                      <button
                        type="button"
                        onClick={() => onChangeSingleValue(autoFixValue)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium text-brand-700 bg-brand-50 hover:bg-brand-100 border border-brand-200 rounded shrink-0 cursor-pointer"
                      >
                        <Wand2 className="w-3 h-3" aria-hidden="true" />
                        <span>Auto-fix</span>
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="custom-display-label"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Custom Display Text (Optional)
                  </label>
                  <input
                    id="custom-display-label"
                    type="text"
                    value={config.customDisplayText}
                    onChange={(e) =>
                      onChangeConfig((prev) => ({
                        ...prev,
                        customDisplayText: e.target.value,
                      }))
                    }
                    placeholder="Defaults to encoded value"
                    className="w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-600"
                  />
                </div>
              </div>
            ) : (
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3">
                <div className="flex items-start gap-2.5">
                  <Layers
                    className="w-4 h-4 text-brand-600 mt-0.5 shrink-0"
                    aria-hidden="true"
                  />
                  <div className="text-xs text-slate-600 leading-relaxed">
                    Batch mode is active with{' '}
                    <span className="font-semibold text-slate-900 tabular-nums">
                      {batchCount}
                    </span>{' '}
                    queued labels
                    {batchValidCount !== undefined && batchCount > 0 && (
                      <>
                        {' '}
                        (
                        <span
                          className={
                            batchValidCount === batchCount
                              ? 'text-emerald-700 font-medium'
                              : 'text-amber-700 font-medium'
                          }
                        >
                          {batchValidCount} valid for {formatSpec.shortName}
                        </span>
                        )
                      </>
                    )}
                    . Shared size, typography, and style settings apply to every item
                    in the queue.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onJumpToBatch}
                  className="w-full py-2 px-3 text-xs font-medium text-brand-700 bg-white hover:bg-brand-50 border border-brand-200 rounded-lg transition-colors cursor-pointer"
                >
                  Open Bulk Import & Queue Table
                </button>
              </div>
            )}
          </div>
        )}

        {activeTab === 'size' && (
          <div className="space-y-5">
            {/* Unit Switcher */}
            <div>
              <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                Measurement Unit
              </span>
              <div className="grid grid-cols-3 gap-1 p-1 studio-track rounded-lg">
                {(
                  [
                    { id: 'in', label: 'Inches (in)' },
                    { id: 'mm', label: 'mm' },
                    { id: 'cm', label: 'cm' },
                  ] as { id: DimensionUnit; label: string }[]
                ).map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => handleUnitSwitch(u.id)}
                    className={`py-1.5 px-2 text-xs font-medium rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                      config.unit === u.id
                        ? 'studio-thumb text-slate-900'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {u.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Width & Height */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-semibold text-slate-700">
                  Label Dimensions ({config.unit})
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onChangeConfig((prev) => ({
                      ...prev,
                      lockAspect: !prev.lockAspect,
                    }))
                  }
                  className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded border transition-colors cursor-pointer ${
                    config.lockAspect
                      ? 'bg-brand-50 text-brand-700 border-brand-200'
                      : 'bg-white text-slate-600 border-slate-200 hover:text-slate-900'
                  }`}
                >
                  {config.lockAspect ? (
                    <Lock className="w-3 h-3" aria-hidden="true" />
                  ) : (
                    <Unlock className="w-3 h-3" aria-hidden="true" />
                  )}
                  <span>{config.lockAspect ? 'Locked' : 'Lock Ratio'}</span>
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="dim-width"
                    className="block text-xs text-slate-500 mb-1"
                  >
                    Width ({config.unit})
                  </label>
                  <input
                    id="dim-width"
                    type="number"
                    min={UNIT_MIN[config.unit]}
                    max={UNIT_MAX[config.unit] * 2}
                    step={UNIT_STEP[config.unit]}
                    value={config.width}
                    onChange={(e) => handleWidthChange(e.target.value)}
                    className="w-full h-9 px-2.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-600"
                  />
                </div>
                <div>
                  <label
                    htmlFor="dim-height"
                    className="block text-xs text-slate-500 mb-1"
                  >
                    Height ({config.unit})
                  </label>
                  <input
                    id="dim-height"
                    type="number"
                    min={UNIT_MIN[config.unit]}
                    max={UNIT_MAX[config.unit] * 2}
                    step={UNIT_STEP[config.unit]}
                    value={config.height}
                    onChange={(e) => handleHeightChange(e.target.value)}
                    className="w-full h-9 px-2.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-600"
                  />
                </div>
              </div>
              <p className="text-xs font-mono tabular-nums text-slate-500 mt-2">
                Output canvas: {pxW} × {pxH} px at {config.dpi} DPI
              </p>
            </div>

            {/* DPI & Quiet Zone */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="dpi-select"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Raster DPI
                </label>
                <select
                  id="dpi-select"
                  value={config.dpi}
                  onChange={(e) =>
                    onChangeConfig((prev) => ({
                      ...prev,
                      dpi: Number(e.target.value),
                    }))
                  }
                  className="w-full h-9 px-2.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-600"
                >
                  <option value={96}>96 DPI (Screen)</option>
                  <option value={150}>150 DPI (Draft)</option>
                  <option value={300}>300 DPI (Print)</option>
                  <option value={600}>600 DPI (Press)</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="quiet-zone-input"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Quiet Zone ({config.unit})
                </label>
                <input
                  id="quiet-zone-input"
                  type="number"
                  min={0}
                  max={config.unit === 'mm' ? 30 : config.unit === 'cm' ? 3 : 1.2}
                  step={config.unit === 'mm' ? 0.5 : 0.02}
                  value={config.padding}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    if (!Number.isNaN(val)) {
                      onChangeConfig((prev) => ({
                        ...prev,
                        padding: Math.max(0, val),
                      }));
                    }
                  }}
                  className="w-full h-9 px-2.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-600"
                />
              </div>
            </div>

            <div className="h-px bg-slate-200" />

            {/* Presets */}
            <div>
              <span className="block text-xs font-semibold text-slate-700 mb-2">
                Standard Label Presets
              </span>
              <div className="space-y-1.5">
                {DIMENSION_PRESETS.map((preset) => {
                  const isMatch =
                    preset.unit === config.unit &&
                    Math.abs(preset.width - config.width) < 0.01 &&
                    Math.abs(preset.height - config.height) < 0.01;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onApplyPreset(preset)}
                      className={`w-full px-3 py-2 text-left rounded-lg border transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                        isMatch
                          ? 'bg-brand-50/70 border-brand-300 text-slate-900'
                          : 'bg-white border-slate-200 hover:border-slate-300 text-slate-700'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate">
                          {preset.name}
                        </div>
                        <div className="text-xs text-slate-500 truncate">
                          {preset.description}
                        </div>
                      </div>
                      <span className="text-xs font-mono tabular-nums text-slate-500 shrink-0">
                        {formatDimValue(preset.width, preset.unit)}×
                        {formatDimValue(preset.height, preset.unit)} {preset.unit}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'text' && (
          <div className="space-y-5">
            {/* Placement */}
            <div>
              <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                Text Placement
              </span>
              <div className="grid grid-cols-3 gap-1 p-1 studio-track rounded-lg">
                {(
                  [
                    { id: 'above', label: 'Above' },
                    { id: 'below', label: 'Below' },
                    { id: 'hidden', label: 'Hidden' },
                  ] as { id: TextPlacement; label: string }[]
                ).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() =>
                      onChangeConfig((prev) => ({ ...prev, textPlacement: p.id }))
                    }
                    className={`py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      config.textPlacement === p.id
                        ? 'studio-thumb text-slate-900'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Font Selection */}
            <div>
              <label
                htmlFor="label-font-select"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Font Family
              </label>
              <select
                id="label-font-select"
                value={config.fontId}
                onChange={(e) =>
                  onChangeConfig((prev) => ({
                    ...prev,
                    fontId: e.target.value as LabelFontId,
                  }))
                }
                className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-600"
              >
                {LABEL_FONTS.map((font) => (
                  <option key={font.id} value={font.id}>
                    {font.label} — {font.category}
                  </option>
                ))}
              </select>
            </div>

            {/* Size, Weight, Align */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="font-size-pt"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Font Size (pt)
                </label>
                <input
                  id="font-size-pt"
                  type="number"
                  min={5}
                  max={36}
                  step={0.5}
                  value={config.fontSizePt}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    if (!Number.isNaN(v)) {
                      onChangeConfig((prev) => ({
                        ...prev,
                        fontSizePt: Math.max(4, Math.min(48, v)),
                      }));
                    }
                  }}
                  className="w-full h-9 px-2.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Weight
                </span>
                <div className="grid grid-cols-2 gap-1 p-1 studio-track rounded-lg h-9">
                  <button
                    type="button"
                    onClick={() =>
                      onChangeConfig((prev) => ({ ...prev, fontWeight: '400' }))
                    }
                    className={`text-xs font-medium rounded transition-colors cursor-pointer ${
                      config.fontWeight === '400'
                        ? 'studio-thumb text-slate-900'
                        : 'text-slate-600'
                    }`}
                  >
                    Regular
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeConfig((prev) => ({ ...prev, fontWeight: '700' }))
                    }
                    className={`text-xs font-semibold rounded transition-colors cursor-pointer ${
                      config.fontWeight === '700'
                        ? 'studio-thumb text-slate-900'
                        : 'text-slate-600'
                    }`}
                  >
                    Bold
                  </button>
                </div>
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                Text Alignment
              </span>
              <div className="grid grid-cols-3 gap-1 p-1 studio-track rounded-lg">
                {(['left', 'center', 'right'] as TextAlignment[]).map((align) => (
                  <button
                    key={align}
                    type="button"
                    onClick={() =>
                      onChangeConfig((prev) => ({ ...prev, textAlign: align }))
                    }
                    className={`py-1.5 text-xs font-medium capitalize rounded-md transition-colors cursor-pointer ${
                      config.textAlign === align
                        ? 'studio-thumb text-slate-900'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {align}
                  </button>
                ))}
              </div>
            </div>

            {/* Letter spacing & Gap */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-semibold text-slate-700">Tracking</span>
                  <span className="font-mono tabular-nums text-slate-500">
                    {config.letterSpacingEm.toFixed(2)}em
                  </span>
                </div>
                <input
                  type="range"
                  min={-0.05}
                  max={0.35}
                  step={0.01}
                  value={config.letterSpacingEm}
                  onChange={(e) =>
                    onChangeConfig((prev) => ({
                      ...prev,
                      letterSpacingEm: parseFloat(e.target.value),
                    }))
                  }
                  className="w-full accent-brand-600"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-semibold text-slate-700">Text Gap</span>
                  <span className="font-mono tabular-nums text-slate-500">
                    {config.textGapMm.toFixed(1)}mm
                  </span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={8}
                  step={0.5}
                  value={config.textGapMm}
                  onChange={(e) =>
                    onChangeConfig((prev) => ({
                      ...prev,
                      textGapMm: parseFloat(e.target.value),
                    }))
                  }
                  className="w-full accent-brand-600"
                />
              </div>
            </div>

            <div className="h-px bg-slate-200" />

            {/* Prefix, Suffix, Caption */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Prefix
                </label>
                <input
                  type="text"
                  placeholder="e.g. SKU: "
                  value={config.textPrefix}
                  onChange={(e) =>
                    onChangeConfig((prev) => ({
                      ...prev,
                      textPrefix: e.target.value,
                    }))
                  }
                  className="w-full h-9 px-2.5 text-xs bg-white border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Suffix
                </label>
                <input
                  type="text"
                  placeholder="e.g.  (US)"
                  value={config.textSuffix}
                  onChange={(e) =>
                    onChangeConfig((prev) => ({
                      ...prev,
                      textSuffix: e.target.value,
                    }))
                  }
                  className="w-full h-9 px-2.5 text-xs bg-white border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Top Header Caption (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. WAREHOUSE ASSET TAG"
                value={config.secondaryCaption}
                onChange={(e) =>
                  onChangeConfig((prev) => ({
                    ...prev,
                    secondaryCaption: e.target.value,
                  }))
                }
                className="w-full h-9 px-2.5 text-xs bg-white border border-slate-300 rounded-lg"
              />
            </div>

            {/* Text Color */}
            <div className="space-y-2">
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={config.matchForegroundText}
                  onChange={(e) =>
                    onChangeConfig((prev) => ({
                      ...prev,
                      matchForegroundText: e.target.checked,
                    }))
                  }
                  className="rounded border-slate-300 text-brand-600 focus:ring-brand-600"
                />
                <span>Match text color to barcode color</span>
              </label>
              {!config.matchForegroundText && (
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={config.textColor}
                    onChange={(e) =>
                      onChangeConfig((prev) => ({
                        ...prev,
                        textColor: e.target.value,
                      }))
                    }
                    className="h-9 w-12 rounded border border-slate-300 cursor-pointer bg-white p-0.5"
                    aria-label="Text color picker"
                  />
                  <input
                    type="text"
                    value={config.textColor}
                    onChange={(e) =>
                      onChangeConfig((prev) => ({
                        ...prev,
                        textColor: e.target.value,
                      }))
                    }
                    className="flex-1 h-9 px-2.5 text-xs font-mono uppercase bg-white border border-slate-300 rounded-lg"
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'style' && (
          <div className="space-y-5">
            {/* Colors */}
            <div className="space-y-3">
              <div>
                <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Code Foreground Color
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={config.foregroundColor}
                    onChange={(e) =>
                      onChangeConfig((prev) => ({
                        ...prev,
                        foregroundColor: e.target.value,
                      }))
                    }
                    className="h-9 w-12 rounded border border-slate-300 cursor-pointer bg-white p-0.5"
                    aria-label="Foreground color"
                  />
                  <input
                    type="text"
                    value={config.foregroundColor}
                    onChange={(e) =>
                      onChangeConfig((prev) => ({
                        ...prev,
                        foregroundColor: e.target.value,
                      }))
                    }
                    className="flex-1 h-9 px-2.5 text-xs font-mono uppercase bg-white border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="flex items-center gap-1.5 mt-2">
                  {COLOR_SWATCHES.map((swatch) => (
                    <button
                      key={swatch.hex}
                      type="button"
                      title={swatch.name}
                      aria-label={`Set color ${swatch.name}`}
                      onClick={() =>
                        onChangeConfig((prev) => ({
                          ...prev,
                          foregroundColor: swatch.hex,
                        }))
                      }
                      className={`w-6 h-6 rounded border cursor-pointer transition-transform hover:scale-105 ${
                        config.foregroundColor.toLowerCase() ===
                        swatch.hex.toLowerCase()
                          ? 'ring-2 ring-brand-600 ring-offset-1 border-white'
                          : 'border-slate-300'
                      }`}
                      style={{ backgroundColor: swatch.hex }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-semibold text-slate-700">
                    Background Color
                  </span>
                  <label className="flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.transparentBg}
                      onChange={(e) =>
                        onChangeConfig((prev) => ({
                          ...prev,
                          transparentBg: e.target.checked,
                        }))
                      }
                      className="rounded border-slate-300 text-brand-600"
                    />
                    <span>Transparent (PNG/SVG)</span>
                  </label>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    disabled={config.transparentBg}
                    value={config.backgroundColor}
                    onChange={(e) =>
                      onChangeConfig((prev) => ({
                        ...prev,
                        backgroundColor: e.target.value,
                      }))
                    }
                    className="h-9 w-12 rounded border border-slate-300 cursor-pointer bg-white p-0.5 disabled:opacity-40"
                    aria-label="Background color"
                  />
                  <input
                    type="text"
                    disabled={config.transparentBg}
                    value={config.backgroundColor}
                    onChange={(e) =>
                      onChangeConfig((prev) => ({
                        ...prev,
                        backgroundColor: e.target.value,
                      }))
                    }
                    className="flex-1 h-9 px-2.5 text-xs font-mono uppercase bg-white border border-slate-300 rounded-lg disabled:bg-slate-100 disabled:text-slate-400"
                  />
                </div>
              </div>
            </div>

            <div className="h-px bg-slate-200" />

            {/* Border & Corner Radius */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={config.showBorder}
                    onChange={(e) =>
                      onChangeConfig((prev) => ({
                        ...prev,
                        showBorder: e.target.checked,
                      }))
                    }
                    className="rounded border-slate-300 text-brand-600"
                  />
                  <span>Draw Label Frame Border</span>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-600">Corner Radius</span>
                    <span className="font-mono tabular-nums text-slate-500">
                      {config.cornerRadiusMm.toFixed(1)}mm
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={10}
                    step={0.5}
                    value={config.cornerRadiusMm}
                    onChange={(e) =>
                      onChangeConfig((prev) => ({
                        ...prev,
                        cornerRadiusMm: parseFloat(e.target.value),
                      }))
                    }
                    className="w-full accent-brand-600"
                  />
                </div>
                {config.showBorder && (
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-600">Stroke Width</span>
                      <span className="font-mono tabular-nums text-slate-500">
                        {config.borderWidthPt}pt
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.5}
                      max={4}
                      step={0.25}
                      value={config.borderWidthPt}
                      onChange={(e) =>
                        onChangeConfig((prev) => ({
                          ...prev,
                          borderWidthPt: parseFloat(e.target.value),
                        }))
                      }
                      className="w-full accent-brand-600"
                    />
                  </div>
                )}
              </div>

              {config.showBorder && (
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={config.borderColor}
                    onChange={(e) =>
                      onChangeConfig((prev) => ({
                        ...prev,
                        borderColor: e.target.value,
                      }))
                    }
                    className="h-8 w-10 rounded border border-slate-300 cursor-pointer bg-white p-0.5"
                    aria-label="Border color"
                  />
                  <input
                    type="text"
                    value={config.borderColor}
                    onChange={(e) =>
                      onChangeConfig((prev) => ({
                        ...prev,
                        borderColor: e.target.value,
                      }))
                    }
                    className="flex-1 h-8 px-2.5 text-xs font-mono uppercase bg-white border border-slate-300 rounded-md"
                  />
                </div>
              )}
            </div>

            <div className="h-px bg-slate-200" />

            {/* Format-Specific Controls */}
            {config.format === 'qrcode' ? (
              <div className="space-y-4">
                <div>
                  <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                    QR Error Correction
                  </span>
                  <div className="grid grid-cols-4 gap-1 p-1 studio-track rounded-lg">
                    {(
                      [
                        { id: 'L', label: 'L (7%)' },
                        { id: 'M', label: 'M (15%)' },
                        { id: 'Q', label: 'Q (25%)' },
                        { id: 'H', label: 'H (30%)' },
                      ] as { id: QrErrorCorrection; label: string }[]
                    ).map((ecc) => (
                      <button
                        key={ecc.id}
                        type="button"
                        onClick={() =>
                          onChangeConfig((prev) => ({ ...prev, qrEcc: ecc.id }))
                        }
                        className={`py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                          config.qrEcc === ecc.id
                            ? 'studio-thumb text-slate-900'
                            : 'text-slate-600'
                        }`}
                      >
                        {ecc.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Module Geometry
                  </span>
                  <div className="grid grid-cols-3 gap-1 p-1 studio-track rounded-lg">
                    {(
                      [
                        { id: 'square', label: 'Square' },
                        { id: 'rounded', label: 'Rounded' },
                        { id: 'dots', label: 'Dots' },
                      ] as { id: QrModuleStyle; label: string }[]
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() =>
                          onChangeConfig((prev) => ({
                            ...prev,
                            qrModuleStyle: m.id,
                          }))
                        }
                        className={`py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                          config.qrModuleStyle === m.id
                            ? 'studio-thumb text-slate-900'
                            : 'text-slate-600'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Finder Eye Shape
                  </span>
                  <div className="grid grid-cols-3 gap-1 p-1 studio-track rounded-lg">
                    {(
                      [
                        { id: 'square', label: 'Square' },
                        { id: 'rounded', label: 'Rounded' },
                        { id: 'circle', label: 'Circle' },
                      ] as { id: QrEyeStyle; label: string }[]
                    ).map((eye) => (
                      <button
                        key={eye.id}
                        type="button"
                        onClick={() =>
                          onChangeConfig((prev) => ({
                            ...prev,
                            qrEyeStyle: eye.id,
                          }))
                        }
                        className={`py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                          config.qrEyeStyle === eye.id
                            ? 'studio-thumb text-slate-900'
                            : 'text-slate-600'
                        }`}
                      >
                        {eye.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.qrCustomEyeColor}
                      onChange={(e) =>
                        onChangeConfig((prev) => ({
                          ...prev,
                          qrCustomEyeColor: e.target.checked,
                        }))
                      }
                      className="rounded border-slate-300 text-brand-600"
                    />
                    <span>Custom Finder Eye Accent Color</span>
                  </label>
                  {config.qrCustomEyeColor && (
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={config.qrEyeColor}
                        onChange={(e) =>
                          onChangeConfig((prev) => ({
                            ...prev,
                            qrEyeColor: e.target.value,
                          }))
                        }
                        className="h-8 w-10 rounded border border-slate-300 cursor-pointer bg-white p-0.5"
                      />
                      <input
                        type="text"
                        value={config.qrEyeColor}
                        onChange={(e) =>
                          onChangeConfig((prev) => ({
                            ...prev,
                            qrEyeColor: e.target.value,
                          }))
                        }
                        className="flex-1 h-8 px-2.5 text-xs font-mono uppercase bg-white border border-slate-300 rounded-md"
                      />
                    </div>
                  )}
                </div>
              </div>
            ) : formatSpec.category === '1D' ? (
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-semibold text-slate-700">
                      Bar Height Fill
                    </span>
                    <span className="font-mono tabular-nums text-slate-500">
                      {Math.round(config.barHeightRatio * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.45}
                    max={1}
                    step={0.05}
                    value={config.barHeightRatio}
                    onChange={(e) =>
                      onChangeConfig((prev) => ({
                        ...prev,
                        barHeightRatio: parseFloat(e.target.value),
                      }))
                    }
                    className="w-full accent-brand-600"
                  />
                </div>

                {formatSpec.supportsCheckDigit && (
                  <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.includeCheckDigit}
                      onChange={(e) =>
                        onChangeConfig((prev) => ({
                          ...prev,
                          includeCheckDigit: e.target.checked,
                        }))
                      }
                      className="rounded border-slate-300 text-brand-600"
                    />
                    <span>Append Optional Checksum Digit</span>
                  </label>
                )}
              </div>
            ) : null}
          </div>
        )}
      </div>

      {/* Settings Preset Footer: Save / Load JSON */}
      <div className="px-5 py-3.5 border-t border-slate-200/80 bg-gradient-to-b from-slate-50/70 to-slate-100/50 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-700">
            Configuration Preset
          </span>
          <button
            type="button"
            onClick={onResetSettings}
            className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
            title="Reset all customization settings to defaults"
          >
            <RotateCw className="w-3 h-3" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onExportSettings}
            className="studio-btn-secondary inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium text-slate-800 rounded-lg whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Save JSON</span>
          </button>

          <button
            type="button"
            onClick={() => settingsFileInputRef.current?.click()}
            className="studio-btn-secondary inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium text-slate-800 rounded-lg whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Load JSON</span>
          </button>

          <input
            ref={settingsFileInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            aria-label="Import settings JSON file"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                void onImportSettingsFile(file);
              }
              e.target.value = '';
            }}
          />
        </div>

        {settingsFeedback && (
          <div
            className={`text-xs flex items-center gap-1.5 ${
              settingsFeedback.type === 'success'
                ? 'text-emerald-700'
                : 'text-red-700'
            }`}
          >
            {settingsFeedback.type === 'success' ? (
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            )}
            <span className="truncate">{settingsFeedback.message}</span>
          </div>
        )}
      </div>
    </aside>
  );
}
