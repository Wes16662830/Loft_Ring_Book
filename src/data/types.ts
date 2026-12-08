export type Sex = 'cock' | 'hen' | 'unknown';
export type BirdStatus = 'active' | 'sold' | 'lost' | 'dead';

export interface Bird {
  id: string;
  ring_country: string | null;
  ring_number: number | null;
  ring_code: string | null;
  ring_year: number | null;
  name: string | null;
  sex: Sex;
  colour: string | null;
  hatch_date: string | null;
  sire_id: string | null;
  dam_id: string | null;
  clutch_id: string | null;
  status: BirdStatus;
  notes: string | null;
  created_at?: string;
}

export interface Box {
  id: string;
  name: string;
  section: string;
  sort_order: number;
  active: boolean;
  notes: string | null;
}

export interface Season {
  id: string;
  name: string;
  year: number;
  is_active: boolean;
}

export interface Pairing {
  id: string;
  season_id: string;
  pairing_no: number;
  box_id: string | null;
  block: string | null;
  cock_id: string;
  hen_id: string;
  sort_order: number;
  notes: string | null;
}

export interface Clutch {
  id: string;
  pairing_id: string;
  round_no: number;
  laid_date: string | null;
  notes: string | null;
}

export interface RingSequenceRow {
  id: string;
  country: string;
  code: string;
  year: number;
  start_no: number;
  end_no: number;
  notes: string | null;
}

export interface Comment {
  id: string;
  bird_id: string | null;
  pairing_id: string | null;
  body: string;
  created_at: string;
}

/** A Benzing race or training toss (read-only copy). */
export interface Race {
  id: number;
  season: number;
  kind: 'race' | 'training';
  name: string;
  race_date: string;
  liberation_time: string | null;
  age_category: string | null;
  status: string | null;
  min_distance_km: number | null;
  max_distance_km: number | null;
  birds_basketed: number | null;
  fanciers: number | null;
  arrivals_total: number | null;
  winner_speed: number | null;
  loft_basketed: number | null;
  synced_at: string | null;
}

/** One of this loft's clockings in a race (read-only copy). */
export interface RaceArrival {
  race_id: number;
  ring: string;
  ring_country: string | null;
  ring_year: number | null;
  ring_code: string | null;
  ring_number: number | null;
  rank: number;
  speed: number;
  distance_km: number | null;
  arrival_day: number | null;
  arrival_time: string | null;
  loft_order: number | null;
}

/** A one-loft race entry for a racing season: a bird in a team at a race, or an open slot (no bird). */
export interface OlrEntry {
  id: string;
  season: number;
  /** The race / loft, e.g. "Diaz Challenge". */
  name: string | null;
  team: string | null;
  bird_id: string | null;
  /** Ring as written when no bird is linked (e.g. "2027"). */
  ring_text: string | null;
  /** The bird's name at the race. */
  bird_name: string | null;
  strain: string | null;
  stocktake: string | null;
  notes: string | null;
  sort_order: number;
  created_at?: string;
}

export interface Tables {
  birds: Bird;
  boxes: Box;
  seasons: Season;
  pairings: Pairing;
  clutches: Clutch;
  ring_sequences: RingSequenceRow;
  comments: Comment;
  olr_entries: OlrEntry;
}
export type TableName = keyof Tables;

export type AllData = { [K in Exclude<TableName, 'olr_entries'>]: Tables[K][] } & {
  olr_entries?: OlrEntry[];
  races?: Race[];
  race_arrivals?: RaceArrival[];
};
