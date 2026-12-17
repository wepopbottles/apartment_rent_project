export interface Apartment {
  id: number;
  title: string;
  price: number;
  lat: number;
  lng: number;
  image: string | null;
  owner_id: number;
  description: string;
  rooms: number;
  area: number;
  floor: number;
  address: string;
  views: number;
}