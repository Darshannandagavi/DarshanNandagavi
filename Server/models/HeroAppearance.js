import mongoose from 'mongoose'
import {
  DEFAULT_HERO_APPEARANCE,
  HERO_PRESET_NAMES,
} from '../config/heroAppearance.js'

const presetSchema = new mongoose.Schema(
  {
    waveColor: {
      type: String,
      required: true,
      match: /^#[\da-f]{6}$/i,
    },
    amplitude: { type: Number, required: true, min: 0, max: 10 },
    swell: { type: Number, required: true, min: 0, max: 100 },
    lightAngle: { type: Number, required: true, min: 0, max: 360 },
    speed: { type: Number, required: true, min: 0, max: 2 },
  },
  { _id: false, strict: 'throw' },
)

const presetsSchema = new mongoose.Schema(
  Object.fromEntries(
    HERO_PRESET_NAMES.map((name) => [name, { type: presetSchema, required: true }]),
  ),
  { _id: false, strict: 'throw' },
)

const heroAppearanceSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, default: 'main' },
    heroStyleEnabled: { type: Boolean, required: true, default: false },
    themeSelectorEnabled: { type: Boolean, required: true, default: false },
    defaultTheme: {
      type: String,
      enum: ['original', ...HERO_PRESET_NAMES],
      required: true,
      default: 'original',
    },
    presets: {
      type: presetsSchema,
      required: true,
      default: () => structuredClone(DEFAULT_HERO_APPEARANCE.presets),
    },
  },
  { timestamps: true, strict: 'throw' },
)

export default mongoose.model('HeroAppearance', heroAppearanceSchema)
