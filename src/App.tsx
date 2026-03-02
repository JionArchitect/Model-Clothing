/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { GoogleGenAI } from "@google/genai";
import { 
  Camera, 
  Upload, 
  Settings, 
  Image as ImageIcon, 
  Code, 
  FileText, 
  Sparkles, 
  Loader2, 
  Check, 
  Copy,
  Maximize2,
  User,
  Shirt,
  Move,
  Monitor,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// --- Types ---

type ClothesOption = 'original' | 'generic';
type PoseOption = 'original' | 'generic';
type RatioOption = '9:16' | '4:3' | '1:1' | '3:4';
type QualityOption = '1K' | '2K';
type ViewOption = 'frontal' | 'posterior' | 'double' | 'portrait';
type BackgroundOption = 'original' | 'green';

interface EnhanceState {
  enabled: boolean;
  strength: number; // 0-100
}

interface AppState {
  image: string | null;
  clothes: ClothesOption;
  pose: PoseOption;
  ratio: RatioOption;
  quality: QualityOption;
  view: ViewOption;
  background: BackgroundOption;
  batchSize: number;
  enhance: EnhanceState;
}

// --- Constants ---

const BACKGROUND_COLOR = "#1B4D3E"; // Deep Forest Green

// --- App Component ---

export default function App() {
  const [state, setState] = useState<AppState>({
    image: null,
    clothes: 'original',
    pose: 'original',
    ratio: '9:16',
    quality: '1K',
    view: 'frontal',
    background: 'original',
    batchSize: 1,
    enhance: {
      enabled: false,
      strength: 20,
    }
  });

  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedImages, setGeneratedImages] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<'preview' | 'json' | 'prompt'>('preview');
  const [copySuccess, setCopySuccess] = useState(false);
  const [showEnhanceTooltip, setShowEnhanceTooltip] = useState(false);
  const [loadingMessageIndex, setLoadingMessageIndex] = useState(0);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadingMessages = [
    "Esculpiendo Retrato...",
    "Cuidamos la morfología y anatomía...",
    "Preservando tu identidad facial...",
    "Asegurando cuerpo completo sin recortes...",
    "Normalizando proporciones (Canon de Policleto)...",
    "Preparando entorno de estudio profesional...",
    "Optimizando para fitting de ropa...",
    "Finalizando detalles de alta resolución..."
  ];

  useEffect(() => {
    let interval: any;
    if (isGenerating) {
      interval = setInterval(() => {
        setLoadingMessageIndex((prev) => (prev + 1) % loadingMessages.length);
      }, 3000);
    } else {
      setLoadingMessageIndex(0);
    }
    return () => clearInterval(interval);
  }, [isGenerating]);

  // --- Logic ---

  const isBatchAllowed = state.clothes === 'generic' && state.pose === 'generic';

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setState(prev => ({ ...prev, image: event.target?.result as string }));
        setGeneratedImages([]);
      };
      reader.readAsDataURL(file);
    }
  };

  const generateJSONWithState = (s: AppState) => {
    const isOriginalClothes = s.clothes === 'original';
    const isOriginalPose = s.pose === 'original';
    const isPortrait = s.view === 'portrait';
    const isPosterior = s.view === 'posterior';
    const isDouble = s.view === 'double';
    const isBatchAllowed = s.pose === 'generic' && s.clothes === 'generic';

    // Base instructions based on user's provided JSONs
    const editInstructions: any = {
      reference_image: {
        source: "attached_image",
        used_only_for: [
          "face_identity_maximum",
          ...(isPortrait ? ["facial_structure_exact", "skin_texture_exact", "hair_pattern_exact", "original_expression_exact"] : ["facial_structure_exact", "skin_texture_reference", "body_structure_reference"]),
          ...(isOriginalClothes ? ["original_clothes_exact", "clothes_style_exact"] : []),
          "masculine_physical_traits_reference",
          ...(isOriginalPose ? ["original_pose_exact", "original_lighting_reference"] : [])
        ]
      },
      subject_profile: {
        gender_expression: "masculine",
        age_representation: "approximately_35_years",
        presence: isPortrait ? "adult_masculine_intimate" : "adult_masculine",
        avoid_youthful_or_aged_exaggeration: true
      },
      canon_polykleitos: {
        enabled: true,
        head_unit_base: "original_face_size",
        head_to_body_ratio: "1:7",
        ...(isPortrait ? {} : {
          torso_ratio: "2.5_heads",
          leg_ratio: "3.5_heads",
          arm_ratio: "2_heads",
          shoulder_width: "head_width_x3"
        }),
        enforce_natural_scaling: true,
        maintain_original_proportions: isOriginalPose,
        distortion_correction: {
          neutralize_wide_angle: true,
          enforce_verticality: !isOriginalPose,
          perspective_normalization: isOriginalPose ? "maintain_original" : "fixed_camera_eye_level"
        }
      },
      transformation: {
        view: isPortrait ? "close_up_tight_crop_face_dominant" : 
              isDouble ? "double_view_frontal_and_posterior" :
              isPosterior ? "back_rear_full_body" : "front_frontal_full_body",
        orientation: isOriginalPose ? "original_angle_preserved" : (isPosterior ? "180_degree_direct" : "0_degree_direct"),
        frame: isPortrait ? "close_up_tight_crop_face_dominant" : "full_body_complete_no_crop",
        composition: isPortrait ? "face_centered_maximum_presence" : "centered_balanced_editorial",
        extension: isOriginalPose ? "generate_missing_body_parts_matching_original_angle" : "generate_full_body_from_existing",
        pose_alteration: isOriginalPose ? "none_strictly_forbidden" : (isPosterior ? "transform_to_neutral_back" : "transform_to_neutral_frontal"),
        visible_areas: isPortrait ? ["full_face", "neck", "upper_chest", "shoulders", "hair", "ears"] : 
                      isPosterior ? ["back_of_head", "neck", "back", "back_of_arms", "buttocks", "back_of_legs", "calves", "heels"] :
                      ["face", "neck", "chest", "front_torso", "front_of_legs", "front_of_arms", "abdomen", "feet"]
      },
      pose: {
        position: isOriginalPose ? "preserve_original_exactly_no_change" : "standing_straight_natural_confident",
        legs: isOriginalPose ? "original_position_preserved_extended" : "straight_relaxed_feet_visible",
        arms: isOriginalPose ? "original_position_preserved_extended" : "relaxed_hanging_sides_with_subtle_masculine_tension",
        viewpoint: isOriginalPose ? "original_perspective_maintained" : (isPosterior ? "directly_back" : "directly_front"),
        head: isOriginalPose ? "original_tilt_rotation_preserved" : (isPosterior ? "level_facing_away" : "level_facing_camera"),
        spine_alignment: isOriginalPose ? "original_preserved" : "vertical_straight",
        buttocks: "masculine_natural_soft_realistic",
        pelvic_posture: "neutral_masculine_alignment"
      },
      styling: {
        fashion_direction: isOriginalClothes ? "original_clothes_100_percent_preserved" : "new_outfit_tank_top_briefs",
        upper_body: isOriginalClothes ? "original_preserved" : "fitted_sleeveless_tank_top",
        lower_body: isOriginalClothes ? "original_preserved" : "minimal_briefs_underwear",
        fit: isOriginalClothes ? "exactly_as_photographed_improved_silhouette" : "tailored_clean_tight_close_natural",
        fabric_behavior: "natural_weight_with_soft_translucency_and_folds",
        avoid_trendy_excess: true,
        clothing_modification: isOriginalClothes ? "none_strictly_forbidden" : "adapt_to_new_pose_realistically"
      },
      facial_character: {
        expression: isOriginalPose ? "original_expression_preserved_exactly" : "neutral_confident_masculine",
        skin_detail: "realistic_texture_age_appropriate_pores_visible",
        features: "defined_but_natural",
        identity_match: "exactly_reference_image",
        face_reshaping: "forbidden_preserve_structure"
      },
      enhance: {
        enabled: s.enhance.enabled,
        strength: s.enhance.strength / 100,
        allowed_ops: ["mesh_alignment", "contour_smoothing", "symmetry_adjust", "minor_proportion_normalize", "surface_clean", "pose_snap"],
        forbidden_ops: ["volume_increase", "fabric_simulation", "identity_alteration", "gender_swap", "shadow_deepening"],
        symmetry_threshold: 0.05,
        proportion_limit: 0.04
      },
      background: {
        type: s.background === 'green' ? "studio_solid_replacement" : "original_preserved",
        color: "dark_green",
        shade: "deep_forest_green",
        hex_reference: BACKGROUND_COLOR,
        edge_treatment: "clean_mask_no_fringing",
        floor_wall_separation: s.background === 'green' ? "visible_shadow_line" : "none",
        shadow_preservation: "keep_original_subject_shadows"
      },
      output: {
        aspect_ratio: s.ratio,
        resolution: s.quality,
        batch_size: isBatchAllowed ? s.batchSize : 1
      },
      constraints: [
        isPortrait ? "close_up_crop_only" : "full_body_visible",
        "no_cropping",
        "face_identity_maximum_priority",
        "no_face_reshaping",
        "no_beauty_filter",
        "no_plastic_skin",
        "no_generic_model_look",
        "photographic_realism",
        "apply_polykleitos_proportions",
        isOriginalClothes ? "original_clothes_preserved" : "original_clothes_replaced",
        isOriginalPose ? "pose_original_preserved" : "pose_changed_to_neutral"
      ]
    };

    return {
      action: "image_edit",
      action_input: {
        edit_instructions: editInstructions
      }
    };
  };

  const generatePromptTextWithState = (s: AppState) => {
    const isOriginalClothes = s.clothes === 'original';
    const isOriginalPose = s.pose === 'original';
    const isGreenBg = s.background === 'green';
    const isPortrait = s.view === 'portrait';
    const isPosterior = s.view === 'posterior';
    const isDouble = s.view === 'double';
    
    let viewDesc = "";
    if (isPortrait) {
      viewDesc = "Portrait view from head to upper chest, centered, hair visible, small top margin. Face centered maximum presence.";
    } else if (isDouble) {
      viewDesc = "Double view showing both Frontal and Posterior full-body versions in the same image side-by-side.";
    } else if (isPosterior) {
      viewDesc = "Full-body posterior (back) view, head to feet. Orientation 180 degree direct.";
    } else {
      viewDesc = "Full-body frontal view, head to feet. Orientation 0 degree direct.";
    }

    const clothingDesc = isOriginalClothes 
      ? "Original clothes preserved exactly, refitted for clean silhouette. Fabric behavior with natural weight and folds." 
      : "Generic placeholder clothing: fitted beige neutral tank top and matching briefs/shorts. No texture, no shine, no exaggerated folds, no extra volume, no decorative elements. Minimal uniform shadows for contour reading only.";

    const bgDesc = isGreenBg 
      ? `Solid dark green studio background (hex ${BACKGROUND_COLOR}). Crucial: show a clear visual difference between floor and wall using a subtle shadow line to ensure feet are clearly separated from the background.`
      : "Original background preserved.";

    const enhanceDesc = s.enhance.enabled 
      ? `Apply technical enhancement (strength ${s.enhance.strength}%): refine mesh alignment, smooth contours (2-3px max), adjust symmetry, normalize proportions (±4% max), clean surface artifacts, and snap pose alignment. Do not add volume or change identity.`
      : "";

    const poseDesc = isOriginalPose 
      ? 'Original pose preserved exactly with seamless extension to full body if needed, maintaining original angle and perspective.' 
      : (isPosterior ? 'Neutral standing back pose, straight relaxed legs, feet visible, arms relaxed at sides, head level facing away.' : 'Neutral standing frontal pose, straight relaxed legs, feet visible, arms relaxed at sides with subtle masculine tension, head level facing camera, vertical spine alignment.');

    return `Photorealistic ${isPortrait ? 'portrait' : 'full-body'} generation, aspect ratio ${s.ratio}, resolution ${s.quality}. 

${viewDesc}

Preserved identity: maximum facial structure preservation, exact eye shape, nose geometry, skin texture, and hair style. Cuidamos la identidad en cada detalle.

Body: Athletic masculine structure, approximately 35 years old. Canon of Polykleitos proportions (1:7 ratio). 
CRITICAL: If the original image is cropped or incomplete, you MUST complete the body parts (e.g., legs, feet) to ensure a full-body result. Ensure 100% of the subject is within the frame, especially feet, with no cropping. Cuidamos la morfología y anatomía.

Pose: ${poseDesc}

Clothing: ${clothingDesc}

Background: ${bgDesc}

${enhanceDesc}

Constraints: Subject 100% in frame, feet visible, clean contours for 2D/3D mesh mapping, no plastic skin, no beauty filter, no generic model look.`;
  };

  const generateJSON = () => generateJSONWithState(state);
  const generatePromptText = () => generatePromptTextWithState(state);

  const handleGenerate = async (overrideState?: Partial<AppState>) => {
    const currentState = overrideState ? { ...state, ...overrideState } : state;
    if (!currentState.image) return;
    
    if (overrideState) {
      setState(prev => ({ ...prev, ...overrideState }));
    }

    setIsGenerating(true);
    setGeneratedImages([]);
    setIsSidebarOpen(false); // Close sidebar on mobile

    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        throw new Error("La clave de API (GEMINI_API_KEY) no está configurada.");
      }
      const ai = new GoogleGenAI({ apiKey });
      const prompt = generatePromptTextWithState(currentState);
      
      // Extract base64 data from the data URL
      const base64Data = currentState.image.split(',')[1];
      const mimeType = currentState.image.split(',')[0].split(':')[1].split(';')[0];

      const isBatchAllowed = currentState.pose === 'generic' && currentState.clothes === 'generic';
      const count = isBatchAllowed ? currentState.batchSize : 1;
      
      // Parallel generation for speed
      const generationPromises = Array.from({ length: count }).map(async (index) => {
        try {
          const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: {
              parts: [
                {
                  inlineData: {
                    data: base64Data,
                    mimeType: mimeType,
                  },
                },
                {
                  text: prompt,
                }
              ],
            },
          });

          if (!response.candidates || response.candidates.length === 0) {
            return { error: "No se recibieron candidatos del modelo." };
          }

          const candidate = response.candidates[0];
          
          if (candidate.finishReason === 'SAFETY') {
            return { error: "Bloqueado por filtros de seguridad." };
          }

          if (candidate.finishReason && candidate.finishReason !== 'STOP') {
            return { error: `Finalizado con motivo: ${candidate.finishReason}` };
          }

          for (const part of candidate.content?.parts || []) {
            if (part.inlineData) {
              return { image: `data:image/png;base64,${part.inlineData.data}` };
            }
          }
          
          return { error: "El modelo no devolvió ninguna imagen en la respuesta." };
        } catch (e: any) {
          console.error(`Individual generation ${index} failed:`, e);
          return { error: e.message || "Error en la generación individual." };
        }
      });

      const results = await Promise.all(generationPromises);
      const validImages = results.filter(r => 'image' in r).map(r => (r as any).image);
      const errors = results.filter(r => 'error' in r).map(r => (r as any).error);
      
      if (validImages.length === 0) {
        const uniqueErrors = Array.from(new Set(errors));
        throw new Error(uniqueErrors.join(" | ") || "No se pudieron generar imágenes.");
      }

      setGeneratedImages(validImages);
      setActiveTab('preview');
    } catch (error: any) {
      console.error("Generation failed:", error);
      alert(`Error en la generación: ${error.message || "Error desconocido"}`);
    } finally {
      setIsGenerating(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    });
  };

  // --- Render Helpers ---

  const ToggleGroup = ({ 
    label, 
    options, 
    value, 
    onChange,
    icon: Icon
  }: { 
    label: string, 
    options: { label: string, value: any }[], 
    value: any, 
    onChange: (val: any) => void,
    icon?: any
  }) => (
    <div className="mb-6">
      <div className="flex items-center gap-2 mb-2">
        {Icon && <Icon size={16} className="text-slate-400" />}
        <label className="text-sm font-semibold text-slate-300 uppercase tracking-wider">{label}</label>
      </div>
      <div className={`grid ${options.length > 2 ? 'grid-cols-2' : 'grid-cols-2'} gap-1 bg-slate-900/50 p-1 rounded-xl border border-slate-800`}>
        {options.map((opt) => (
          <button
            key={opt.value}
            onClick={() => onChange(opt.value)}
            className={`py-2 px-3 rounded-lg text-[11px] font-bold transition-all duration-200 ${
              value === opt.value 
                ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/20' 
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-slate-200 font-sans selection:bg-emerald-500/30">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-[#0a0a0f]/80 backdrop-blur-xl border-b border-slate-800/50 px-6 py-4 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="lg:hidden p-2 hover:bg-slate-800 rounded-lg text-slate-400 transition-colors"
          >
            <Settings size={20} />
          </button>
          <div className="bg-emerald-500 p-2 rounded-xl shadow-lg shadow-emerald-500/20">
            <Camera className="text-white" size={24} />
          </div>
          <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
            AI Photo Studio
          </h1>
        </div>
        <div className="hidden md:flex items-center gap-4 text-xs font-mono text-slate-500">
          <span className="flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            CANON DE POLICLETO
          </span>
          <span className="text-slate-700">|</span>
          <span className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-sm bg-[#1B4D3E] border border-white/10" />
            FONDO VERDE #1B4D3E
          </span>
        </div>
      </header>

      <main className="max-w-[1600px] mx-auto p-4 md:p-6 grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-8">
        {/* Sidebar */}
        <aside className={`
          fixed inset-0 z-40 lg:relative lg:inset-auto lg:block
          ${isSidebarOpen ? 'block' : 'hidden'}
          bg-[#0a0a0f] lg:bg-transparent p-6 lg:p-0 overflow-y-auto
          space-y-8 transition-all duration-300
        `}>
          <div className="flex items-center justify-between lg:hidden mb-6">
            <h2 className="text-lg font-bold text-white">Configuración</h2>
            <button onClick={() => setIsSidebarOpen(false)} className="p-2 text-slate-400">
              <X size={24} />
            </button>
          </div>
          <section>
            <div className="flex items-center gap-2 mb-4">
              <ImageIcon size={18} className="text-emerald-500" />
              <h2 className="text-sm font-bold text-slate-400 uppercase tracking-widest">Imagen de Referencia</h2>
            </div>
            
            <div 
              onClick={() => fileInputRef.current?.click()}
              className={`relative group cursor-pointer overflow-hidden rounded-2xl border-2 border-dashed transition-all duration-300 ${
                state.image 
                  ? 'border-emerald-500/50 aspect-auto min-h-[200px]' 
                  : 'border-slate-800 hover:border-emerald-500/50 aspect-square flex flex-col items-center justify-center bg-slate-900/30'
              }`}
            >
              {state.image ? (
                <div className="relative w-full h-full">
                  <img src={state.image} alt="Reference" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-sm">
                    <div className="bg-white/10 p-3 rounded-full border border-white/20">
                      <Upload className="text-white" size={24} />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center p-8">
                  <div className="bg-slate-800/50 p-4 rounded-2xl mb-4 inline-block group-hover:scale-110 transition-transform duration-300">
                    <Upload className="text-slate-400 group-hover:text-emerald-400" size={32} />
                  </div>
                  <p className="text-slate-300 font-medium mb-1">Subir fotografía</p>
                  <p className="text-xs text-slate-500">Face ID se preservará automáticamente</p>
                </div>
              )}
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleImageUpload} 
                className="hidden" 
                accept="image/*" 
              />
            </div>
          </section>

          <section className="bg-slate-900/30 rounded-3xl border border-slate-800/50 p-6">
            <div className="flex items-center gap-2 mb-6">
              <Settings size={18} className="text-emerald-500" />
              <h2 className="text-sm font-bold text-slate-400 uppercase tracking-widest">Configuración</h2>
            </div>

            <ToggleGroup 
              label="Vista" 
              icon={Maximize2}
              value={state.view} 
              onChange={(v) => setState(s => ({ ...s, view: v }))}
              options={[
                { label: 'Frontal', value: 'frontal' },
                { label: 'Posterior', value: 'posterior' },
                { label: 'Doble', value: 'double' },
                { label: 'Retrato', value: 'portrait' }
              ]} 
            />

            <ToggleGroup 
              label="Vestimenta" 
              icon={Shirt}
              value={state.clothes} 
              onChange={(v) => setState(s => ({ ...s, clothes: v }))}
              options={[
                { label: 'Original', value: 'original' },
                { label: 'Genérica', value: 'generic' }
              ]} 
            />

            <ToggleGroup 
              label="Pose" 
              icon={Move}
              value={state.pose} 
              onChange={(v) => setState(s => ({ ...s, pose: v }))}
              options={[
                { label: 'Original', value: 'original' },
                { label: 'Genérica', value: 'generic' }
              ]} 
            />

            <ToggleGroup 
              label="Fondo" 
              icon={ImageIcon}
              value={state.background} 
              onChange={(v) => setState(s => ({ ...s, background: v }))}
              options={[
                { label: 'Original', value: 'original' },
                { label: 'Verde', value: 'green' }
              ]} 
            />

            <div className="mb-6">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Sparkles size={16} className="text-slate-400" />
                  <label className="text-sm font-semibold text-slate-300 uppercase tracking-wider">Enhance</label>
                </div>
                <div className="relative">
                  <button 
                    onMouseEnter={() => setShowEnhanceTooltip(true)}
                    onMouseLeave={() => setShowEnhanceTooltip(false)}
                    className="text-slate-500 hover:text-emerald-400 transition-colors"
                  >
                    <Settings size={14} />
                  </button>
                  {showEnhanceTooltip && (
                    <div className="absolute bottom-full right-0 mb-2 w-64 p-3 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl z-50 text-[10px] leading-relaxed text-slate-400">
                      Refina malla y contornos para mejorar el fitting. No altera proporciones ni añade volumen. Recomendado en fotos con artefactos o desajustes.
                    </div>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-4 bg-slate-900/50 p-3 rounded-xl border border-slate-800">
                <button
                  onClick={() => setState(s => ({ ...s, enhance: { ...s.enhance, enabled: !s.enhance.enabled } }))}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    state.enhance.enabled ? 'bg-emerald-500 text-white' : 'bg-slate-800 text-slate-500'
                  }`}
                >
                  {state.enhance.enabled ? 'ON' : 'OFF'}
                </button>
                <input 
                  type="range" 
                  min="0" 
                  max="100" 
                  value={state.enhance.strength}
                  disabled={!state.enhance.enabled}
                  onChange={(e) => setState(s => ({ ...s, enhance: { ...s.enhance, strength: parseInt(e.target.value) } }))}
                  className="flex-1 accent-emerald-500 h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer disabled:opacity-30"
                />
                <span className="text-xs font-mono text-slate-500 w-8 text-right">{state.enhance.strength}%</span>
              </div>
            </div>

            <div className="mb-6">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Monitor size={16} className="text-slate-400" />
                  <label className="text-sm font-semibold text-slate-300 uppercase tracking-wider">Lotes</label>
                </div>
                {!isBatchAllowed && (
                  <span className="text-[10px] text-amber-500 font-bold uppercase">Solo Genérico</span>
                )}
              </div>
              <div className="flex items-center gap-3">
                <input 
                  type="number" 
                  min="1" 
                  max="10" 
                  value={state.batchSize}
                  disabled={!isBatchAllowed}
                  onChange={(e) => setState(s => ({ ...s, batchSize: Math.max(1, Math.min(10, parseInt(e.target.value) || 1)) }))}
                  className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-4 py-2 text-sm font-mono text-emerald-400 focus:outline-none focus:border-emerald-500/50 disabled:opacity-30 disabled:cursor-not-allowed"
                />
              </div>
            </div>

            <ToggleGroup 
              label="Calidad" 
              icon={Monitor}
              value={state.quality} 
              onChange={(v) => setState(s => ({ ...s, quality: v }))}
              options={[
                { label: '1K', value: '1K' },
                { label: '2K', value: '2K' }
              ]} 
            />

            <button
              disabled={!state.image || isGenerating}
              onClick={handleGenerate}
              className="w-full mt-4 py-4 px-6 rounded-2xl bg-gradient-to-br from-emerald-400 to-emerald-600 text-white font-bold text-lg shadow-xl shadow-emerald-500/20 hover:shadow-emerald-500/40 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0 flex items-center justify-center gap-2"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="animate-spin" size={20} />
                  Generando...
                </>
              ) : (
                <>
                  <Sparkles size={20} />
                  Generar Retrato
                </>
              )}
            </button>

            <div className="mt-6 p-4 rounded-2xl bg-emerald-500/5 border border-emerald-500/20">
              <p className="text-xs text-emerald-400/80 leading-relaxed">
                <strong className="text-emerald-400 block mb-1">Procesamiento Real:</strong>
                Esta herramienta utiliza Gemini 2.5 Flash Image para generar el retrato final preservando tu identidad.
              </p>
            </div>
          </section>
        </aside>

        {/* Main Content */}
        <div className="flex flex-col h-full min-h-[600px]">
          <div className="bg-slate-900/30 rounded-3xl border border-slate-800/50 flex flex-col flex-1 overflow-hidden">
            {/* Tabs */}
            <div className="flex bg-slate-900/50 border-b border-slate-800/50 items-center justify-between pr-4">
              <div className="flex">
                {[
                  { id: 'preview', label: 'Vista Previa', icon: ImageIcon },
                  ...(showAdvanced ? [
                    { id: 'json', label: 'JSON Config', icon: Code },
                    { id: 'prompt', label: 'Prompt Texto', icon: FileText },
                  ] : []),
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`flex items-center gap-2 px-6 py-4 text-sm font-bold transition-all relative ${
                      activeTab === tab.id 
                        ? 'text-emerald-400' 
                        : 'text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    <tab.icon size={16} />
                    {tab.label}
                    {activeTab === tab.id && (
                      <motion.div 
                        layoutId="activeTab" 
                        className="absolute bottom-0 left-0 right-0 h-0.5 bg-emerald-500" 
                      />
                    )}
                  </button>
                ))}
              </div>
              <button 
                onClick={() => {
                  setShowAdvanced(!showAdvanced);
                  if (showAdvanced) setActiveTab('preview');
                }}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-[10px] font-bold transition-all ${
                  showAdvanced ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-800 text-slate-500 hover:text-slate-300'
                }`}
              >
                <Settings size={12} />
                {showAdvanced ? 'OCULTAR AVANZADO' : 'MOSTRAR AVANZADO'}
              </button>
            </div>

            {/* Tab Content */}
            <div className="flex-1 p-8 relative overflow-auto">
              <AnimatePresence mode="wait">
                {activeTab === 'preview' && (
                  <motion.div
                    key="preview"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="h-full flex flex-col items-center justify-center"
                  >
                    {isGenerating ? (
                      <div className="text-center">
                        <div className="relative mb-6">
                          <div className="w-20 h-20 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin mx-auto" />
                          <Sparkles className="absolute inset-0 m-auto text-emerald-500 animate-pulse" size={32} />
                        </div>
                        <h3 className="text-xl font-bold text-white mb-2">{loadingMessages[loadingMessageIndex]}</h3>
                        <p className="text-slate-500 max-w-xs mx-auto">
                          {loadingMessageIndex === 0 ? "Aplicando proporciones clásicas y preservando rasgos faciales." : 
                           loadingMessageIndex === 1 ? "Asegurando coherencia anatómica y fisiológica." :
                           loadingMessageIndex === 2 ? "Analizando micro-rasgos para una identidad exacta." :
                           "Este proceso garantiza un modelo apto para fitting de prendas."}
                        </p>
                      </div>
                    ) : generatedImages.length > 0 ? (
                      <div className="w-full max-w-5xl space-y-8">
                        <div className={`grid gap-6 ${generatedImages.length === 1 ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'}`}>
                          {generatedImages.map((img, idx) => (
                            <div key={idx} className="relative group rounded-3xl overflow-hidden shadow-2xl shadow-black/50 border border-slate-800">
                              <img 
                                src={img} 
                                alt={`Generated ${idx}`} 
                                className="w-full h-auto object-contain bg-slate-950" 
                              />
                              <div className="absolute top-4 right-4 flex gap-2">
                                <button 
                                  onClick={() => {
                                    const link = document.createElement('a');
                                    link.href = img;
                                    link.download = `portrait-${idx}-${Date.now()}.png`;
                                    link.click();
                                  }}
                                  className="bg-black/60 hover:bg-black/80 backdrop-blur-md p-3 rounded-2xl text-white transition-all border border-white/10"
                                >
                                  <Upload className="rotate-180" size={20} />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                        <div className="flex flex-col sm:flex-row items-center justify-between p-6 bg-emerald-500/5 border border-emerald-500/20 rounded-3xl gap-4">
                          <div className="flex items-center gap-4">
                            <div className="bg-emerald-500/20 p-3 rounded-2xl">
                              <Check className="text-emerald-400" size={24} />
                            </div>
                            <div>
                              <p className="font-bold text-emerald-400">Generación Exitosa</p>
                              <p className="text-xs text-emerald-400/60">Identidad preservada al 100%</p>
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-3 w-full sm:w-auto">
                            <button 
                              onClick={() => handleGenerate({ view: 'frontal' })}
                              className="flex-1 sm:flex-none text-xs font-bold text-slate-300 border border-slate-700 hover:bg-slate-800 px-4 py-2 rounded-xl transition-colors flex items-center justify-center gap-2"
                            >
                              <User size={14} />
                              Vista Frontal
                            </button>
                            <button 
                              onClick={() => handleGenerate({ view: 'posterior' })}
                              className="flex-1 sm:flex-none text-xs font-bold text-slate-300 border border-slate-700 hover:bg-slate-800 px-4 py-2 rounded-xl transition-colors flex items-center justify-center gap-2"
                            >
                              <Move className="rotate-180" size={14} />
                              Vista Posterior
                            </button>
                            <button 
                              onClick={() => handleGenerate({ view: 'portrait' })}
                              className="flex-1 sm:flex-none text-xs font-bold text-slate-300 border border-slate-700 hover:bg-slate-800 px-4 py-2 rounded-xl transition-colors flex items-center justify-center gap-2"
                            >
                              <Camera size={14} />
                              Retrato
                            </button>
                            {generatedImages.length > 1 && (
                              <button 
                                onClick={() => {
                                  generatedImages.forEach((img, idx) => {
                                    const link = document.createElement('a');
                                    link.href = img;
                                    link.download = `portrait-batch-${idx}-${Date.now()}.png`;
                                    link.click();
                                  });
                                }}
                                className="flex-1 sm:flex-none text-xs font-bold text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/10 px-4 py-2 rounded-xl transition-colors flex items-center justify-center gap-2"
                              >
                                <Upload className="rotate-180" size={14} />
                                Descargar Todo
                              </button>
                            )}
                            <button 
                              onClick={() => handleGenerate()}
                              className="flex-1 sm:flex-none text-xs font-bold text-white bg-emerald-500 hover:bg-emerald-600 px-6 py-2 rounded-xl transition-colors"
                            >
                              Regenerar
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center text-slate-600">
                        <div className="bg-slate-900/50 p-8 rounded-[40px] mb-6 inline-block border border-slate-800/50">
                          <ImageIcon size={64} strokeWidth={1} />
                        </div>
                        <h3 className="text-lg font-bold text-slate-400 mb-2">Sin Resultado</h3>
                        <p className="max-w-xs mx-auto text-sm">
                          Sube una imagen y haz clic en "Generar Retrato" para ver la magia.
                        </p>
                      </div>
                    )}
                  </motion.div>
                )}

                {activeTab === 'json' && (
                  <motion.div
                    key="json"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="h-full"
                  >
                    <div className="relative group h-full">
                      <pre className="h-full bg-slate-950 p-6 rounded-2xl border border-slate-800 font-mono text-sm text-emerald-400 overflow-auto scrollbar-hide">
                        {JSON.stringify(generateJSON(), null, 2)}
                      </pre>
                      <button 
                        onClick={() => copyToClipboard(JSON.stringify(generateJSON(), null, 2))}
                        className="absolute top-4 right-4 bg-slate-900/80 hover:bg-slate-800 backdrop-blur-md p-3 rounded-xl text-slate-300 border border-slate-700 transition-all flex items-center gap-2"
                      >
                        {copySuccess ? <Check size={16} /> : <Copy size={16} />}
                        <span className="text-xs font-bold">{copySuccess ? 'Copiado' : 'Copiar'}</span>
                      </button>
                    </div>
                  </motion.div>
                )}

                {activeTab === 'prompt' && (
                  <motion.div
                    key="prompt"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="h-full"
                  >
                    <div className="relative group h-full">
                      <div className="h-full bg-slate-950 p-8 rounded-2xl border border-slate-800 font-sans text-slate-300 leading-relaxed overflow-auto whitespace-pre-wrap">
                        {generatePromptText()}
                      </div>
                      <button 
                        onClick={() => copyToClipboard(generatePromptText())}
                        className="absolute top-4 right-4 bg-slate-900/80 hover:bg-slate-800 backdrop-blur-md p-3 rounded-xl text-slate-300 border border-slate-700 transition-all flex items-center gap-2"
                      >
                        {copySuccess ? <Check size={16} /> : <Copy size={16} />}
                        <span className="text-xs font-bold">{copySuccess ? 'Copiado' : 'Copiar'}</span>
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Footer Info */}
          <div className="mt-6 flex items-center gap-6 text-[10px] font-bold text-slate-600 uppercase tracking-[0.2em]">
            <span className="flex items-center gap-2">
              <User size={12} />
              Preservación de Identidad: Máxima
            </span>
            <span className="flex items-center gap-2">
              <Monitor size={12} />
              Motor: Gemini 2.5 Flash Image
            </span>
            <span className="flex items-center gap-2">
              <Sparkles size={12} />
              Estilo: Editorial Studio
            </span>
          </div>
        </div>
      </main>
    </div>
  );
}
