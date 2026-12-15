import { CheckCircle2, FileCheck2, IdCard, ImagePlus, Pencil, Phone, ShieldCheck, UploadCloud } from 'lucide-react';
import React, { useState } from 'react';
import { COMMUNITY_AID_IMAGE } from '../data/seedData';
import {
  AidFormConfig,
  DEFAULT_AID_FORM_CONFIG,
  DEFAULT_MAIN_SITE_CONTENT,
  EVIDENCE_TYPE_LABELS,
  EvidenceDocumentType,
  FIELD_LIMITS,
  MainSiteContentConfig,
  PHONE_REGEX,
  VULNERABILITY_LABELS,
  VulnerabilityCategory,
  WARDS,
  compressAndUploadImage,
  normalizeKenyanPhone,
} from '../types';

interface AidApplicationSectionProps {
  villages?: string[];
  isSignedIn: boolean;
  defaultName: string;
  onRequestSignIn: () => void;
  onSubmitApplication: (payload: {
    applicantName: string;
    applicantPhone: string;
    familyHeadName: string;
    ward: string;
    villageOrEstate: string;
    householdSize: number;
    vulnerabilityCategory: VulnerabilityCategory;
    situationSummary: string;
    evidenceUrl: string;
    evidenceDocumentType: EvidenceDocumentType;
    evidenceCaption: string;
    idCardUrl: string;
    birthCertsUrl: string;
    elderName: string;
    elderPhone: string;
    duvetQuantityRequested: number;
  }) => Promise<void>;
  mainContent?: MainSiteContentConfig;
  formConfig?: AidFormConfig;
  adminMode?: boolean;
  onOpenAdminSiteContent?: (tab?: 'hero' | 'store' | 'story') => void;
}

export function AidApplicationSection({
  villages,
  isSignedIn,
  defaultName,
  onRequestSignIn,
  onSubmitApplication,
  mainContent = DEFAULT_MAIN_SITE_CONTENT,
  formConfig = DEFAULT_AID_FORM_CONFIG,
  adminMode = false,
  onOpenAdminSiteContent,
}: AidApplicationSectionProps) {
  const villageOptions = villages && villages.length > 0 ? villages : [...WARDS];
  const [applicantName, setApplicantName] = useState(defaultName);
  const [applicantPhone, setApplicantPhone] = useState('');
  const [familyHeadName, setFamilyHeadName] = useState('');
  const [ward, setWard] = useState<string>(villageOptions[0]);
  const [villageOrEstate, setVillageOrEstate] = useState('');
  const [elderName, setElderName] = useState('');
  const [elderPhone, setElderPhone] = useState('');
  const [householdSize, setHouseholdSize] = useState(4);
  const [vulnerabilityCategory, setVulnerabilityCategory] =
    useState<VulnerabilityCategory>('elderly');
  const [duvetQuantityRequested, setDuvetQuantityRequested] = useState(2);
  const [situationSummary, setSituationSummary] = useState('');

  const [idCardUrl, setIdCardUrl] = useState('');
  const [uploadingIdCard, setUploadingIdCard] = useState(false);

  const [birthCertsUrl, setBirthCertsUrl] = useState('');
  const [uploadingBirthCerts, setUploadingBirthCerts] = useState(false);

  const [evidenceDocumentType, setEvidenceDocumentType] =
    useState<EvidenceDocumentType>('household_photo');
  const [evidenceCaption, setEvidenceCaption] = useState('');
  const [evidenceUrl, setEvidenceUrl] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleUploadSlot = async (
    file: File | undefined,
    setBusy: (v: boolean) => void,
    setUrl: (url: string) => void,
    label: string,
  ) => {
    if (!file) return;
    setErrorMsg(null);
    setBusy(true);
    try {
      const url = await compressAndUploadImage(file);
      setUrl(url);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : `Unable to upload ${label}.`);
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!isSignedIn) {
      onRequestSignIn();
      return;
    }

    const cleanApplicant = (applicantName || defaultName).trim();
    const cleanPhone = normalizeKenyanPhone(applicantPhone);
    const cleanFamilyHead = familyHeadName.trim();
    const cleanVillage = villageOrEstate.trim();
    const cleanElderName = elderName.trim();
    const cleanElderPhone = normalizeKenyanPhone(elderPhone);
    const cleanSummary = situationSummary.trim();
    const cleanCaption = evidenceCaption.trim();

    if (cleanApplicant.length < 2 || cleanApplicant.length > FIELD_LIMITS.displayNameMax) {
      setErrorMsg('Your name must be 2–100 characters.');
      return;
    }
    if (!PHONE_REGEX.test(cleanPhone)) {
      setErrorMsg('Please enter a valid phone number (for example 0712345678).');
      return;
    }
    if (cleanFamilyHead.length < 2 || cleanFamilyHead.length > FIELD_LIMITS.displayNameMax) {
      setErrorMsg('Please enter the name of the family head (2–100 characters).');
      return;
    }
    if (cleanVillage.length < FIELD_LIMITS.villageMin || cleanVillage.length > FIELD_LIMITS.villageMax) {
      setErrorMsg('Please enter the village or estate name.');
      return;
    }
    if (cleanElderName.length < 2 || cleanElderName.length > FIELD_LIMITS.displayNameMax) {
      setErrorMsg('Please enter your village elder’s name for verification.');
      return;
    }
    if (!PHONE_REGEX.test(cleanElderPhone)) {
      setErrorMsg('Please enter a valid phone number for your village elder (for example 0712345678).');
      return;
    }
    if (cleanSummary.length < FIELD_LIMITS.summaryMin || cleanSummary.length > FIELD_LIMITS.summaryMax) {
      setErrorMsg(
        `Please write at least ${FIELD_LIMITS.summaryMin} characters explaining the family's need.`,
      );
      return;
    }
    if (!idCardUrl) {
      setErrorMsg('Please upload a clear copy of your National ID card.');
      return;
    }
    if (!birthCertsUrl) {
      setErrorMsg('Please upload a photo of the birth certificates of the family members.');
      return;
    }
    if (!evidenceUrl) {
      setErrorMsg('Please upload a photo of the home or supporting letter.');
      return;
    }
    if (cleanCaption.length < FIELD_LIMITS.captionMin || cleanCaption.length > FIELD_LIMITS.captionMax) {
      setErrorMsg('Please add a short note describing the home photo or letter.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmitApplication({
        applicantName: cleanApplicant,
        applicantPhone: cleanPhone,
        familyHeadName: cleanFamilyHead,
        ward,
        villageOrEstate: cleanVillage,
        householdSize: Number(householdSize),
        vulnerabilityCategory,
        situationSummary: cleanSummary,
        evidenceUrl,
        evidenceDocumentType,
        evidenceCaption: cleanCaption,
        idCardUrl,
        birthCertsUrl,
        elderName: cleanElderName,
        elderPhone: cleanElderPhone,
        duvetQuantityRequested: Number(duvetQuantityRequested),
      });
      setSuccessMsg(
        `Application sent for ${cleanFamilyHead} (${ward}). Administration will review your documents and contact village elder ${cleanElderName} for verification.`,
      );
      setFamilyHeadName('');
      setVillageOrEstate('');
      setElderName('');
      setElderPhone('');
      setSituationSummary('');
      setIdCardUrl('');
      setBirthCertsUrl('');
      setEvidenceUrl('');
      setEvidenceCaption('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to send your application.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="bg-white text-neutral-950 py-16 lg:py-20 border-b border-neutral-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Our Story — About Our Leader & Integrity Standard */}
        <div id="about" className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch mb-14 scroll-mt-24">
          <div className="lg:col-span-6 rounded-2xl overflow-hidden border border-neutral-200 bg-neutral-100 min-h-[300px]">
            <img
              src={COMMUNITY_AID_IMAGE}
              alt="Our leader and volunteer team delivering warm duvets to families"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-center"
            />
          </div>

          <div className="lg:col-span-6 flex flex-col justify-between gap-6">
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-1.5">
                  <p className="text-xs font-bold text-[#D91E2A]">
                    {mainContent.storyEyebrow}
                  </p>
                  <h2 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-neutral-950 [text-wrap:balance]">
                    {mainContent.storyTitle}
                  </h2>
                </div>
                {adminMode && onOpenAdminSiteContent && (
                  <button
                    type="button"
                    onClick={() => onOpenAdminSiteContent('story')}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-neutral-300 bg-white hover:border-[#D91E2A] hover:text-[#D91E2A] text-[11px] font-semibold text-neutral-700 transition-colors cursor-pointer shrink-0"
                  >
                    <Pencil className="w-3 h-3" aria-hidden="true" />
                    <span>Edit Story & Steps</span>
                  </button>
                )}
              </div>
              <p className="text-sm sm:text-base text-neutral-700 leading-relaxed">
                {mainContent.storyBody}
              </p>
              <div className="bg-neutral-50 border border-neutral-200 rounded-xl p-4 space-y-1.5">
                <p className="text-xs font-bold text-[#D91E2A]">{mainContent.integrityTitle}</p>
                <p className="text-xs sm:text-sm text-neutral-700 leading-relaxed">
                  {mainContent.integrityBody}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-neutral-200">
              <div>
                <p className="font-mono text-xs font-bold text-[#D91E2A] mb-1">
                  {mainContent.step1Title}
                </p>
                <p className="text-xs text-neutral-600 leading-relaxed">
                  {mainContent.step1Body}
                </p>
              </div>
              <div>
                <p className="font-mono text-xs font-bold text-[#D91E2A] mb-1">
                  {mainContent.step2Title}
                </p>
                <p className="text-xs text-neutral-600 leading-relaxed">
                  {mainContent.step2Body}
                </p>
              </div>
              <div>
                <p className="font-mono text-xs font-bold text-[#D91E2A] mb-1">
                  {mainContent.step3Title}
                </p>
                <p className="text-xs text-neutral-600 leading-relaxed">
                  {mainContent.step3Body}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div id="aid" className="max-w-4xl mx-auto scroll-mt-20">
          <div className="bg-neutral-50 border border-neutral-200 rounded-2xl p-5 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-5 h-5 text-[#D91E2A] shrink-0" aria-hidden="true" />
                <h3 className="font-display text-xl font-bold text-neutral-950">
                  {formConfig.formTitle}
                </h3>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="aid-applicant" className="block text-xs font-semibold text-neutral-700 mb-1.5">
                    {formConfig.nameLabel}
                  </label>
                  <input
                    id="aid-applicant"
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.displayNameMax}
                    value={applicantName || defaultName}
                    onChange={(e) => setApplicantName(e.target.value)}
                    placeholder={formConfig.namePlaceholder}
                    className="w-full px-3.5 py-2.5 min-h-[44px] bg-white border border-neutral-300 rounded-lg text-sm focus:outline-none focus:border-[#D91E2A]"
                  />
                </div>

                <div>
                  <label htmlFor="aid-phone" className="block text-xs font-semibold text-neutral-700 mb-1.5">
                    {formConfig.phoneLabel}
                  </label>
                  <input
                    id="aid-phone"
                    type="tel"
                    required
                    maxLength={16}
                    value={applicantPhone}
                    onChange={(e) => setApplicantPhone(e.target.value)}
                    placeholder={formConfig.phonePlaceholder}
                    className="w-full px-3.5 py-2.5 min-h-[44px] bg-white border border-neutral-300 rounded-lg text-sm font-mono focus:outline-none focus:border-[#D91E2A]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="aid-family-head" className="block text-xs font-semibold text-neutral-700 mb-1.5">
                    {formConfig.familyHeadLabel}
                  </label>
                  <input
                    id="aid-family-head"
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.displayNameMax}
                    value={familyHeadName}
                    onChange={(e) => setFamilyHeadName(e.target.value)}
                    placeholder={formConfig.familyHeadPlaceholder}
                    className="w-full px-3.5 py-2.5 min-h-[44px] bg-white border border-neutral-300 rounded-lg text-sm focus:outline-none focus:border-[#D91E2A]"
                  />
                </div>

                <div>
                  <label htmlFor="aid-ward" className="block text-xs font-semibold text-neutral-700 mb-1.5">
                    {formConfig.wardLabel}
                  </label>
                  <select
                    id="aid-ward"
                    value={ward}
                    onChange={(e) => setWard(e.target.value)}
                    className="w-full px-3.5 py-2.5 min-h-[44px] bg-white border border-neutral-300 rounded-lg text-sm focus:outline-none focus:border-[#D91E2A]"
                  >
                    {villageOptions.map((w) => (
                      <option key={w} value={w}>
                        {w}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-1">
                  <label htmlFor="aid-village" className="block text-xs font-semibold text-neutral-700 mb-1.5">
                    {formConfig.villageLabel}
                  </label>
                  <input
                    id="aid-village"
                    type="text"
                    required
                    maxLength={FIELD_LIMITS.villageMax}
                    value={villageOrEstate}
                    onChange={(e) => setVillageOrEstate(e.target.value)}
                    placeholder={formConfig.villagePlaceholder}
                    className="w-full px-3.5 py-2.5 min-h-[44px] bg-white border border-neutral-300 rounded-lg text-sm focus:outline-none focus:border-[#D91E2A]"
                  />
                </div>

                <div>
                  <label htmlFor="aid-size" className="block text-xs font-semibold text-neutral-700 mb-1.5">
                    {formConfig.householdSizeLabel}
                  </label>
                  <input
                    id="aid-size"
                    type="number"
                    min={1}
                    max={25}
                    required
                    value={householdSize}
                    onChange={(e) => setHouseholdSize(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 min-h-[44px] bg-white border border-neutral-300 rounded-lg text-sm font-mono focus:outline-none focus:border-[#D91E2A]"
                  />
                </div>

                <div>
                  <label htmlFor="aid-qty" className="block text-xs font-semibold text-neutral-700 mb-1.5">
                    {formConfig.duvetsNeededLabel}
                  </label>
                  <input
                    id="aid-qty"
                    type="number"
                    min={1}
                    max={6}
                    required
                    value={duvetQuantityRequested}
                    onChange={(e) => setDuvetQuantityRequested(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 min-h-[44px] bg-white border border-neutral-300 rounded-lg text-sm font-mono focus:outline-none focus:border-[#D91E2A]"
                  />
                </div>
              </div>

              {/* Village Elder Verification */}
              <div className="bg-white border border-neutral-200 rounded-xl p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-[#D91E2A]" aria-hidden="true" />
                  <span className="text-sm font-bold text-neutral-950">
                    {formConfig.elderSectionTitle}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="aid-elder-name" className="block text-xs font-medium text-neutral-700 mb-1">
                      {formConfig.elderNameLabel}
                    </label>
                    <input
                      id="aid-elder-name"
                      type="text"
                      required
                      maxLength={FIELD_LIMITS.displayNameMax}
                      value={elderName}
                      onChange={(e) => setElderName(e.target.value)}
                      placeholder={formConfig.elderNamePlaceholder}
                      className="w-full px-3 py-2 min-h-[40px] border border-neutral-300 rounded-lg text-sm focus:outline-none focus:border-[#D91E2A]"
                    />
                  </div>
                  <div>
                    <label htmlFor="aid-elder-phone" className="block text-xs font-medium text-neutral-700 mb-1">
                      {formConfig.elderPhoneLabel}
                    </label>
                    <input
                      id="aid-elder-phone"
                      type="tel"
                      required
                      maxLength={16}
                      value={elderPhone}
                      onChange={(e) => setElderPhone(e.target.value)}
                      placeholder={formConfig.elderPhonePlaceholder}
                      className="w-full px-3 py-2 min-h-[40px] border border-neutral-300 rounded-lg text-sm font-mono focus:outline-none focus:border-[#D91E2A]"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label htmlFor="aid-category" className="block text-xs font-semibold text-neutral-700 mb-1.5">
                  {formConfig.categoryLabel}
                </label>
                <select
                  id="aid-category"
                  value={vulnerabilityCategory}
                  onChange={(e) => setVulnerabilityCategory(e.target.value as VulnerabilityCategory)}
                  className="w-full px-3.5 py-2.5 min-h-[44px] bg-white border border-neutral-300 rounded-lg text-sm focus:outline-none focus:border-[#D91E2A]"
                >
                  {Object.entries(VULNERABILITY_LABELS).map(([val, label]) => (
                    <option key={val} value={val}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="aid-summary" className="block text-xs font-semibold text-neutral-700">
                    {formConfig.summaryLabel}
                  </label>
                  <span className="text-[11px] font-mono text-neutral-500">
                    {situationSummary.length}/{FIELD_LIMITS.summaryMax}
                  </span>
                </div>
                <textarea
                  id="aid-summary"
                  rows={4}
                  required
                  minLength={FIELD_LIMITS.summaryMin}
                  maxLength={FIELD_LIMITS.summaryMax}
                  value={situationSummary}
                  onChange={(e) => setSituationSummary(e.target.value)}
                  placeholder={formConfig.summaryPlaceholder}
                  className="w-full px-3.5 py-2.5 bg-white border border-neutral-300 rounded-lg text-sm leading-relaxed focus:outline-none focus:border-[#D91E2A]"
                />
              </div>

              {/* Required Verification Uploads: ID Card + Birth Certificates + Home/Letter Proof */}
              <div className="bg-white border border-neutral-200 rounded-xl p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <IdCard className="w-4 h-4 text-[#D91E2A]" aria-hidden="true" />
                    <span className="text-sm font-bold text-neutral-950">
                      {formConfig.docsSectionTitle}
                    </span>
                  </div>
                  <span className="text-xs text-neutral-500">Clear photos (JPEG / PNG)</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="flex flex-col items-center justify-center border border-dashed border-neutral-300 hover:border-[#D91E2A] rounded-xl p-4 bg-neutral-50 cursor-pointer transition-colors">
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) =>
                        handleUploadSlot(
                          e.target.files?.[0],
                          setUploadingIdCard,
                          setIdCardUrl,
                          'ID card copy',
                        )
                      }
                      className="sr-only"
                    />
                    {uploadingIdCard ? (
                      <span className="text-xs font-semibold text-neutral-700">Uploading ID Card...</span>
                    ) : idCardUrl ? (
                      <div className="flex items-center gap-3 w-full">
                        <img
                          src={idCardUrl}
                          alt="Uploaded ID card copy"
                          referrerPolicy="no-referrer"
                          className="w-16 h-12 object-cover rounded-md border border-neutral-200 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                            <FileCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>ID Card Added</span>
                          </div>
                          <p className="text-[11px] text-neutral-500">Tap to replace</p>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center space-y-1">
                        <UploadCloud className="w-5 h-5 text-[#D91E2A] mx-auto" aria-hidden="true" />
                        <p className="text-xs font-semibold text-neutral-900">
                          {formConfig.idCardUploadTitle}
                        </p>
                        <p className="text-[11px] text-neutral-500">Front photo of National ID</p>
                      </div>
                    )}
                  </label>

                  <label className="flex flex-col items-center justify-center border border-dashed border-neutral-300 hover:border-[#D91E2A] rounded-xl p-4 bg-neutral-50 cursor-pointer transition-colors">
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) =>
                        handleUploadSlot(
                          e.target.files?.[0],
                          setUploadingBirthCerts,
                          setBirthCertsUrl,
                          'birth certificates',
                        )
                      }
                      className="sr-only"
                    />
                    {uploadingBirthCerts ? (
                      <span className="text-xs font-semibold text-neutral-700">
                        Uploading Birth Certificates...
                      </span>
                    ) : birthCertsUrl ? (
                      <div className="flex items-center gap-3 w-full">
                        <img
                          src={birthCertsUrl}
                          alt="Uploaded family birth certificates"
                          referrerPolicy="no-referrer"
                          className="w-16 h-12 object-cover rounded-md border border-neutral-200 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                            <FileCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Birth Certificates Added</span>
                          </div>
                          <p className="text-[11px] text-neutral-500">Tap to replace</p>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center space-y-1">
                        <UploadCloud className="w-5 h-5 text-[#D91E2A] mx-auto" aria-hidden="true" />
                        <p className="text-xs font-semibold text-neutral-900">
                          {formConfig.birthCertsUploadTitle}
                        </p>
                        <p className="text-[11px] text-neutral-500">
                          Clear photo of birth certificates
                        </p>
                      </div>
                    )}
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-neutral-100">
                  <div>
                    <label htmlFor="aid-ev-type" className="block text-xs font-medium text-neutral-700 mb-1">
                      {formConfig.proofTypeLabel}
                    </label>
                    <select
                      id="aid-ev-type"
                      value={evidenceDocumentType}
                      onChange={(e) =>
                        setEvidenceDocumentType(e.target.value as EvidenceDocumentType)
                      }
                      className="w-full px-3 py-2 min-h-[40px] border border-neutral-300 rounded-lg text-xs bg-white focus:outline-none focus:border-[#D91E2A]"
                    >
                      {Object.entries(EVIDENCE_TYPE_LABELS).map(([val, label]) => (
                        <option key={val} value={val}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="aid-ev-caption" className="block text-xs font-medium text-neutral-700 mb-1">
                      {formConfig.proofCaptionLabel}
                    </label>
                    <input
                      id="aid-ev-caption"
                      type="text"
                      required
                      minLength={FIELD_LIMITS.captionMin}
                      maxLength={FIELD_LIMITS.captionMax}
                      value={evidenceCaption}
                      onChange={(e) => setEvidenceCaption(e.target.value)}
                      placeholder={formConfig.proofCaptionPlaceholder}
                      className="w-full px-3 py-2 min-h-[40px] border border-neutral-300 rounded-lg text-xs focus:outline-none focus:border-[#D91E2A]"
                    />
                  </div>
                </div>

                <label className="flex flex-col items-center justify-center border border-dashed border-neutral-300 hover:border-[#D91E2A] rounded-xl p-5 bg-neutral-50 cursor-pointer transition-colors">
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) =>
                      handleUploadSlot(
                        e.target.files?.[0],
                        setUploadingPhoto,
                        setEvidenceUrl,
                        'supporting photo',
                      )
                    }
                    className="sr-only"
                  />
                  {uploadingPhoto ? (
                    <span className="text-xs font-semibold text-neutral-700">
                      Uploading photo...
                    </span>
                  ) : evidenceUrl ? (
                    <div className="flex items-center gap-4 w-full">
                      <img
                        src={evidenceUrl}
                        alt="Uploaded family proof"
                        referrerPolicy="no-referrer"
                        className="w-20 h-16 object-cover rounded-lg border border-neutral-200 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                          <FileCheck2 className="w-4 h-4" aria-hidden="true" />
                          <span>Supporting Proof Uploaded</span>
                        </div>
                        <p className="text-xs text-neutral-500 truncate mt-0.5">
                          Click to choose another photo
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center space-y-1">
                      <ImagePlus className="w-6 h-6 text-[#D91E2A] mx-auto" aria-hidden="true" />
                      <p className="text-xs font-semibold text-neutral-900">
                        {formConfig.proofUploadTitle}
                      </p>
                      <p className="text-[11px] text-neutral-500">
                        Only the administration team can inspect your uploaded documents
                      </p>
                    </div>
                  )}
                </label>
              </div>

              {errorMsg && (
                <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
                  {errorMsg}
                </p>
              )}

              {successMsg && (
                <div
                  role="status"
                  className="flex items-start gap-2 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3.5 py-2.5"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{successMsg}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || uploadingPhoto || uploadingIdCard || uploadingBirthCerts}
                className="w-full py-3.5 px-5 min-h-[44px] bg-[#D91E2A] hover:bg-[#B91C1C] disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
              >
                {submitting
                  ? 'Sending Application...'
                  : isSignedIn
                    ? formConfig.submitButtonLabel
                    : formConfig.signInButtonLabel}
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
