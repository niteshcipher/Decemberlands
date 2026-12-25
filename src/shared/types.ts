export type OrnamentType =
  | 'gold_ball'
  | 'red_ball'
  | 'silver_ball'
  | 'bell'
  | 'snowflake'
  | 'candy_cane'
  | 'ribbon'
  | 'lights'
  | 'star'
  | 'personalized'
  | 'hanging_gift'
  | 'stocking'
  | 'mini_wreath'
  | 'hanging_globe';

export type GiftType =
  | 'teddy_bear'
  | 'rose'
  | 'snow_globe'
  | 'heart'
  | 'chocolates'
  | 'star'
  | 'mini_tree'
  | 'custom';

export type WrapColor = 'crimson' | 'emerald' | 'gold' | 'midnight' | 'frost' | 'rose';

export type DanceType = 'holding_hands' | 'slow' | 'waltz' | 'romantic' | 'fun' | 'group';

export type EmoteType =
  | 'none'
  | 'wave'
  | 'clap'
  | 'laugh'
  | 'cheer'
  | 'sit'
  | 'hot_cocoa';

export type MovementState = 'idle' | 'walk' | 'run' | 'jump' | 'skate' | 'sit' | 'dance';

export type GraphicsQuality = 'low' | 'medium' | 'high';
export type SnowDensity = 'off' | 'light' | 'medium' | 'heavy' | 'blizzard';
export type MusicCategory = 'festive' | 'peaceful' | 'romantic' | 'piano' | 'ambience';

export type BodyType = 'male' | 'female';

export type OutfitPreset =
  | 'crimson_santa'
  | 'nordic_monochrome'
  | 'burgundy_reindeer'
  | 'frost_princess'
  | 'velvet_emerald'
  | 'holiday_plaid'
  | 'custom';

export type HairStyle =
  | 'messy_bangs'
  | 'fluffy'
  | 'twintails'
  | 'longcurl'
  | 'short'
  | 'spiky'
  | 'sidepart'
  | 'wavy'
  | 'bob'
  | 'ponytail'
  | 'bun';

export type HatStyle =
  | 'santa'
  | 'bow_giant'
  | 'antlers_pearl'
  | 'antlers_red'
  | 'beanie'
  | 'earmuffs'
  | 'none';

export interface AvatarAppearance {
  bodyType: BodyType;
  outfitPreset?: OutfitPreset;
  skinTone: string;
  hairStyle: HairStyle;
  hairColor: string;
  topStyle: 'jacket' | 'hoodie' | 'coat' | 'dress';
  topColor: string;
  scarfColor: string;
  pantsColor: string;
  bootColor: string;
  hat: HatStyle;
  accessory: 'none' | 'glasses' | 'backpack';
}

export interface PlayerSnapshot {
  id: string;
  userId: string;
  username: string;
  appearance: AvatarAppearance;
  position: [number, number, number];
  rotationY: number;
  movementState: MovementState;
  emote: EmoteType;
  danceType: DanceType | null;
  dancePartnerId: string | null;
  danceLocked?: boolean;
  isOnline: boolean;
  isHost?: boolean;
  lastUpdated: number;
}

export interface TreeOrnament {
  id: string;
  slotIndex: number;
  type: OrnamentType;
  color: string;
  position: [number, number, number];
  rotationY: number;
  scale: number;
  createdBy: string;
  creatorId: string;
  message?: string;
  createdAt: string;
}

export interface GiftRecord {
  id: string;
  type: GiftType;
  senderId: string;
  senderName: string;
  receiverId: string;
  receiverName: string;
  message: string;
  wrapColor: WrapColor;
  customLabel?: string;
  status: 'delivered' | 'opened';
  createdAt: string;
  openedAt?: string;
}

export interface ChatMessage {
  id: string;
  channel: 'room' | 'private';
  senderId: string;
  senderName: string;
  recipientId?: string;
  recipientName?: string;
  text: string;
  createdAt: string;
}

export interface FriendRecord {
  userId: string;
  username: string;
  online: boolean;
  status: 'accepted' | 'pending_incoming' | 'pending_outgoing';
}

export interface DanceInvite {
  id: string;
  fromId: string;
  fromName: string;
  toId: string;
  danceType: DanceType;
  createdAt: string;
}

export interface MusicState {
  trackIndex: number;
  isPlaying: boolean;
  category: MusicCategory | 'all';
  startedAt: number;
  pausedAt: number;
  hostLocked: boolean;
  hostId: string | null;
}

export interface UserProfile {
  userId: string;
  username: string;
  email?: string;
  bio: string;
  appearance: AvatarAppearance;
  isGuest: boolean;
  token?: string;
  authProvider: 'local' | 'supabase';
}

export interface ZoneDefinition {
  id: string;
  name: string;
  description: string;
  center: [number, number, number];
  radius: number;
  spawn: [number, number, number];
  spawnRotationY: number;
  musicZone?: MusicCategory;
}

export interface InteractableTarget {
  id: string;
  kind:
  | 'tree'
  | 'ornament'
  | 'seat'
  | 'cafe_seat'
  | 'dance_floor'
  | 'gift_kiosk'
  | 'photo_booth'
  | 'wishing_well'
  | 'workshop'
  | 'lake_ice'
  | 'player';
  label: string;
  sublabel?: string;
  position: [number, number, number];
  payload?: Record<string, unknown>;
}

export interface WorldSettings {
  graphicsQuality: GraphicsQuality;
  snowDensity: SnowDensity;
  permanentNight: boolean;
  auroraEnabled: boolean;
  shadowsEnabled: boolean;
  cinematicDanceCamera: boolean;
  mobileControls: 'auto' | 'on' | 'off';
  timeSpeed: number; // 1 = 24h in ~24 minutes
  musicVolume: number;
  ambientWindVolume: number;
  ambientFireVolume: number;
  ambientBellsVolume: number;
  footstepVolume: number;
}

export const DEFAULT_MALE_APPEARANCE: AvatarAppearance = {
  bodyType: 'male',
  outfitPreset: 'crimson_santa',
  skinTone: '#f4ece3',
  hairStyle: 'messy_bangs',
  hairColor: '#ece0c2',
  topStyle: 'hoodie',
  topColor: '#b3121e',
  scarfColor: '#9e0e19',
  pantsColor: '#d0d5dc',
  bootColor: '#14151a',
  hat: 'santa',
  accessory: 'none',
};

export const DEFAULT_FEMALE_APPEARANCE: AvatarAppearance = {
  bodyType: 'female',
  outfitPreset: 'crimson_santa',
  skinTone: '#f6efe6',
  hairStyle: 'twintails',
  hairColor: '#f2e6c9',
  topStyle: 'coat',
  topColor: '#a8121f',
  scarfColor: '#f7f5f0',
  pantsColor: '#f2eee6',
  bootColor: '#a8121f',
  hat: 'bow_giant',
  accessory: 'none',
};

export const DEFAULT_APPEARANCE: AvatarAppearance = { ...DEFAULT_MALE_APPEARANCE };

export const AVATAR_PRESETS: Array<{
  id: string;
  label: string;
  subtitle: string;
  appearance: AvatarAppearance;
}> = [
    {
      id: 'ref1-m',
      label: 'Crimson Santa (M)',
      subtitle: 'Red turtleneck, silver baggy pants & Santa hat',
      appearance: { ...DEFAULT_MALE_APPEARANCE },
    },
    {
      id: 'ref1-f',
      label: 'Crimson Ribbon (F)',
      subtitle: 'Fur capelet, gold brocade skirt & twin pigtails',
      appearance: { ...DEFAULT_FEMALE_APPEARANCE },
    },
    {
      id: 'ref2-m',
      label: 'Nordic Mono (M)',
      subtitle: 'Fair Isle sweater, white scarf & fluffy white hair',
      appearance: {
        bodyType: 'male',
        outfitPreset: 'nordic_monochrome',
        skinTone: '#f2efed',
        hairStyle: 'fluffy',
        hairColor: '#eceef2',
        topStyle: 'hoodie',
        topColor: '#1a1d24',
        scarfColor: '#f2f3f5',
        pantsColor: '#14161b',
        bootColor: '#101216',
        hat: 'antlers_pearl',
        accessory: 'none',
      },
    },
    {
      id: 'ref2-f',
      label: 'Snow Pearl (F)',
      subtitle: 'Long silver hair, lace white skirt & pearl antlers',
      appearance: {
        bodyType: 'female',
        outfitPreset: 'nordic_monochrome',
        skinTone: '#f5f2f0',
        hairStyle: 'longcurl',
        hairColor: '#eff1f5',
        topStyle: 'coat',
        topColor: '#f2f3f5',
        scarfColor: '#16181e',
        pantsColor: '#f4f4f6',
        bootColor: '#14161c',
        hat: 'antlers_pearl',
        accessory: 'none',
      },
    },
    {
      id: 'ref3-m',
      label: 'Reindeer Knit (M)',
      subtitle: 'Burgundy graphic sweater, cream scarf & antlers',
      appearance: {
        bodyType: 'male',
        outfitPreset: 'burgundy_reindeer',
        skinTone: '#f2e8df',
        hairStyle: 'messy_bangs',
        hairColor: '#362720',
        topStyle: 'hoodie',
        topColor: '#6d0b14',
        scarfColor: '#eee3d1',
        pantsColor: '#17191e',
        bootColor: '#121317',
        hat: 'antlers_red',
        accessory: 'none',
      },
    },
    {
      id: 'ref3-f',
      label: 'Berry Reindeer (F)',
      subtitle: 'Burgundy knit, cream pleated skirt & brown warmers',
      appearance: {
        bodyType: 'female',
        outfitPreset: 'burgundy_reindeer',
        skinTone: '#f5ebe2',
        hairStyle: 'twintails',
        hairColor: '#1c1718',
        topStyle: 'coat',
        topColor: '#6d0b14',
        scarfColor: '#efe3d1',
        pantsColor: '#f0e7db',
        bootColor: '#3b2419',
        hat: 'antlers_red',
        accessory: 'none',
      },
    },
    {
      id: 'frost-f',
      label: 'Frost Princess Dress',
      subtitle: 'Ice-blue snowflake gown, silver trim & pearl antlers',
      appearance: {
        bodyType: 'female',
        outfitPreset: 'frost_princess',
        skinTone: '#f6f2f0',
        hairStyle: 'longcurl',
        hairColor: '#edf3fa',
        topStyle: 'dress',
        topColor: '#7cbce6',
        scarfColor: '#f2f7fc',
        pantsColor: '#f0f5fa',
        bootColor: '#4c7ea3',
        hat: 'antlers_pearl',
        accessory: 'none',
      },
    },
    {
      id: 'frost-m',
      label: 'Ice Prince Coat',
      subtitle: 'Frost-blue snowflake coat, white scarf & fluffy hair',
      appearance: {
        bodyType: 'male',
        outfitPreset: 'frost_princess',
        skinTone: '#f4efed',
        hairStyle: 'fluffy',
        hairColor: '#e8f0f8',
        topStyle: 'coat',
        topColor: '#6aaad6',
        scarfColor: '#f4f8fc',
        pantsColor: '#dce6f0',
        bootColor: '#2c4159',
        hat: 'earmuffs',
        accessory: 'none',
      },
    },
    {
      id: 'emerald-f',
      label: 'Emerald Velvet Dress',
      subtitle: 'Forest velvet gown, gold trim, fur wrap & top bun',
      appearance: {
        bodyType: 'female',
        outfitPreset: 'velvet_emerald',
        skinTone: '#f5e8dd',
        hairStyle: 'bun',
        hairColor: '#4a291a',
        topStyle: 'dress',
        topColor: '#195e3a',
        scarfColor: '#f5efe6',
        pantsColor: '#f4ede2',
        bootColor: '#3d2417',
        hat: 'bow_giant',
        accessory: 'none',
      },
    },
    {
      id: 'emerald-m',
      label: 'Pine Royalty Jacket',
      subtitle: 'Emerald gold-trimmed jacket, cream scarf & Santa hat',
      appearance: {
        bodyType: 'male',
        outfitPreset: 'velvet_emerald',
        skinTone: '#f2e4d8',
        hairStyle: 'messy_bangs',
        hairColor: '#3b2418',
        topStyle: 'jacket',
        topColor: '#195e3a',
        scarfColor: '#f2e6d0',
        pantsColor: '#232833',
        bootColor: '#3b2416',
        hat: 'santa',
        accessory: 'none',
      },
    },
    {
      id: 'plaid-f',
      label: 'Sugarplum Plaid Dress',
      subtitle: 'Rose tartan dress, fur capelet & wavy blonde curls',
      appearance: {
        bodyType: 'female',
        outfitPreset: 'holiday_plaid',
        skinTone: '#f6ebe2',
        hairStyle: 'wavy',
        hairColor: '#ead4aa',
        topStyle: 'dress',
        topColor: '#99344c',
        scarfColor: '#f5ebe0',
        pantsColor: '#f4ebe2',
        bootColor: '#4a2a20',
        hat: 'bow_giant',
        accessory: 'none',
      },
    },
    {
      id: 'plaid-m',
      label: 'Cocoa Tartan Knit',
      subtitle: 'Rose holiday plaid sweater, cream scarf & antlers',
      appearance: {
        bodyType: 'male',
        outfitPreset: 'holiday_plaid',
        skinTone: '#f2e3d5',
        hairStyle: 'short',
        hairColor: '#753c20',
        topStyle: 'hoodie',
        topColor: '#8c2d44',
        scarfColor: '#f2e6d4',
        pantsColor: '#30221c',
        bootColor: '#2b1b14',
        hat: 'antlers_red',
        accessory: 'none',
      },
    },
  ];

export const ORNAMENT_CATALOG: Array<{
  type: OrnamentType;
  label: string;
  defaultColor: string;
  category: 'ornament' | 'hanging_gift';
  description: string;
}> = [
    { type: 'gold_ball', label: 'Golden Bauble', defaultColor: '#e9b949', category: 'ornament', description: 'Spun-gold filigree glass sphere' },
    { type: 'red_ball', label: 'Crimson Glass Ball', defaultColor: '#c8202c', category: 'ornament', description: 'Ruby heirloom ornament with gold cap' },
    { type: 'silver_ball', label: 'Frosted Silver', defaultColor: '#d7e2ec', category: 'ornament', description: 'Mirror-sheen winter silver globe' },
    { type: 'bell', label: 'Brass Sleigh Bell', defaultColor: '#e0ae48', category: 'ornament', description: 'Flared brass bell with crimson bow' },
    { type: 'snowflake', label: 'Crystal Snowflake', defaultColor: '#b9ecff', category: 'ornament', description: 'Branched glowing ice crystal' },
    { type: 'candy_cane', label: 'Candy Cane', defaultColor: '#d92828', category: 'ornament', description: 'Glossy peppermint hook & ribbon' },
    { type: 'ribbon', label: 'Velvet Bow', defaultColor: '#b81d2d', category: 'ornament', description: 'Layered satin Christmas ribbon bow' },
    { type: 'lights', label: 'Fairy Light Trio', defaultColor: '#ffe099', category: 'ornament', description: 'Glowing warm-white hanging micro LEDs' },
    { type: 'star', label: 'Radiant Star', defaultColor: '#ffd466', category: 'ornament', description: 'Beveled eight-point starburst' },
    { type: 'personalized', label: 'Wish Keepsake Orb', defaultColor: '#f0be59', category: 'ornament', description: 'Engraved glowing globe with your wish' },
    { type: 'hanging_gift', label: 'Hanging Gift Box', defaultColor: '#c61f30', category: 'hanging_gift', description: 'Mini ribbon-wrapped present on a cord' },
    { type: 'stocking', label: 'Christmas Stocking', defaultColor: '#b81d2a', category: 'hanging_gift', description: 'Plush fur-trimmed stocking with candy' },
    { type: 'mini_wreath', label: 'Mini Holly Wreath', defaultColor: '#1f6b3e', category: 'hanging_gift', description: 'Evergreen ring with berries & bow' },
    { type: 'hanging_globe', label: 'Mini Snow Globe', defaultColor: '#9be0ff', category: 'hanging_gift', description: 'Glass orb holding a tiny glowing pine' },
  ];

export const GIFT_CATALOG: Array<{
  type: GiftType;
  label: string;
  description: string;
  accent: string;
}> = [
    { type: 'teddy_bear', label: 'Plush Teddy Bear', description: 'Soft knitted winter bear with a red scarf', accent: '#c98a5b' },
    { type: 'rose', label: 'Velvet Winter Rose', description: 'Single enchanted rose kissed with frost', accent: '#d92b4b' },
    { type: 'snow_globe', label: 'Village Snow Globe', description: 'Swirling glass globe holding a tiny pine tree', accent: '#9ed8f5' },
    { type: 'heart', label: 'Crystal Heart', description: 'Warm glowing ruby heart keepsake', accent: '#f0526c' },
    { type: 'chocolates', label: 'Artisan Chocolates', description: 'Gold-ribboned box of winter truffles', accent: '#8b4e2b' },
    { type: 'star', label: 'Wishing Star', description: 'Suspended golden starlight lantern', accent: '#ffd36b' },
    { type: 'mini_tree', label: 'Tabletop Pine', description: 'Miniature glowing evergreen in a pot', accent: '#2f7a4c' },
    { type: 'custom', label: 'Custom Keepsake', description: 'A ribbon-wrapped box with your custom title', accent: '#e0b15a' },
  ];

export const WRAP_COLORS: Record<WrapColor, { hex: string; ribbon: string; label: string }> = {
  crimson: { hex: '#a31c28', ribbon: '#f0c869', label: 'Crimson & Gold' },
  emerald: { hex: '#1c5d3b', ribbon: '#e6c36a', label: 'Emerald & Gold' },
  gold: { hex: '#cfa03e', ribbon: '#8f1b24', label: 'Gold & Velvet' },
  midnight: { hex: '#1e2f56', ribbon: '#dce6f5', label: 'Midnight & Silver' },
  frost: { hex: '#cfe2f0', ribbon: '#2f5a87', label: 'Frost & Sapphire' },
  rose: { hex: '#a8435e', ribbon: '#f7dce2', label: 'Rose & Pearl' },
};

export const DANCE_STYLES: Array<{
  type: DanceType;
  label: string;
  description: string;
}> = [
    { type: 'holding_hands', label: 'Hold Hands', description: 'Dance face-to-face holding hands together' },
    { type: 'slow', label: 'Slow Dance', description: 'Gentle sway beneath the lantern lights' },
    { type: 'waltz', label: 'Winter Waltz', description: 'Graceful rotating three-step circle' },
    { type: 'romantic', label: 'Romantic Dance', description: 'Close intimate turn in the snow' },
    { type: 'fun', label: 'Fun Festive', description: 'Upbeat bouncy holiday groove' },
    { type: 'group', label: 'Group Dance', description: 'Synchronized circle dance for everyone' },
  ];

export const MUSIC_TRACKS: Array<{
  id: string;
  title: string;
  artist: string;
  category: MusicCategory;
  durationSec: number;
  bpm: number;
  key: 'C' | 'F' | 'G' | 'D' | 'Am';
}> = [
    { id: 'we-wish-you', title: 'We Wish You a Merry Christmas', artist: 'Village Choir & Bells', category: 'festive', durationSec: 132, bpm: 132, key: 'G' },
    { id: 'jingle-bells', title: 'Jingle Bells (Orchestral)', artist: 'Plaza Quartet', category: 'festive', durationSec: 140, bpm: 124, key: 'G' },
    { id: 'silent-night', title: 'Silent Night (Felt Piano & Pad)', artist: 'Village Ensemble', category: 'peaceful', durationSec: 165, bpm: 78, key: 'C' },
    { id: 'winter-waltz', title: 'Candlelight Waltz', artist: 'Hearth & Pine', category: 'romantic', durationSec: 180, bpm: 96, key: 'F' },
    { id: 'midnight-piano', title: 'Snowfall Nocturne', artist: 'Clara Bell', category: 'piano', durationSec: 195, bpm: 72, key: 'Am' },
    { id: 'deck-the-halls', title: 'Deck the Halls (Bright)', artist: 'Village Ensemble', category: 'festive', durationSec: 135, bpm: 118, key: 'F' },
    { id: 'starlight-lullaby', title: 'Starlight Over Pine', artist: 'North Wind Studio', category: 'ambience', durationSec: 210, bpm: 66, key: 'D' },
    { id: 'last-christmas', title: 'Last Christmas', artist: 'Wham! · Winter Piano Arrangement', category: 'festive', durationSec: 190, bpm: 108, key: 'C' },
    { id: 'golden-brown', title: 'Golden Brown', artist: 'The Stranglers · Waltz Piano Arrangement', category: 'peaceful', durationSec: 198, bpm: 104, key: 'D' },
    { id: 'love-story', title: 'Love Story', artist: 'Taylor Swift · Romantic Piano Arrangement', category: 'romantic', durationSec: 210, bpm: 119, key: 'D' },
    { id: 'dandelions', title: 'Dandelions', artist: 'Ruth B. · Soft Piano Arrangement', category: 'romantic', durationSec: 205, bpm: 117, key: 'F' },
    { id: 'sweater-weather', title: 'Sweater Weather', artist: 'The Neighbourhood · Cozy Lo-Fi Piano', category: 'peaceful', durationSec: 215, bpm: 124, key: 'Am' },
    { id: 'city-of-stars', title: 'City of Stars', artist: 'Ryan Gosling · Late-Night Jazz Piano', category: 'piano', durationSec: 185, bpm: 84, key: 'Am' },
  ];

export const TREE_MILESTONE_COUNT = 25;
