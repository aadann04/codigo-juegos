// Ilustración de cada lugar de Impostor: un ícono de línea (Lucide) sobre un círculo de luz del tono del lugar.
// Sigue docs/GUIA-VISUAL.md: íconos finos, colores suaves de la paleta, nada de emoji.
import {
  Anchor, Banknote, Bath, Briefcase, BusFront, Church, Clapperboard, CookingPot, Croissant, Crown, Drama, Dumbbell, Factory, Fence, FerrisWheel,
  FireExtinguisher, Fish, FlaskConical, Flag, Flower2, Fuel, Gift, GraduationCap, Heart, Hospital, Hotel, Landmark, Library, Lock, MapPin,
  Music, PartyPopper, PawPrint, PencilRuler, Pickaxe, Pill, Plane, PlaneTakeoff, Pyramid, Radio, Rocket, Sailboat, Sandwich, School, Scissors,
  Shield, Ship, ShoppingBasket, ShoppingCart, Store, Tent, TentTree, Toothbrush, Tractor, TrainFront, TreePalm, Trees, Trophy, Tv, Umbrella,
  WavesLadder, Wine, Wrench, type LucideIcon,
} from 'lucide-react'

/** Tonos suaves de la paleta de jugadores. */
const TONO = { naranja: '#f4a27a', azul: '#8fb3f9', verde: '#8fd6a8', morado: '#b9a2f5', rosa: '#f3a6c8', amarillo: '#f2d58a', turquesa: '#84d9d2', rojo: '#f08a8a' }

const L: Record<string, [LucideIcon, keyof typeof TONO]> = {
  Mercado: [ShoppingBasket, 'naranja'],
  Tianguis: [Store, 'rosa'],
  'Escuela primaria': [School, 'amarillo'],
  'Salón de clases': [PencilRuler, 'amarillo'],
  Hospital: [Hospital, 'rojo'],
  'Consultorio dental': [Toothbrush, 'turquesa'],
  Playa: [Umbrella, 'turquesa'],
  'Alberca pública': [WavesLadder, 'azul'],
  Cine: [Clapperboard, 'morado'],
  'Estadio de futbol': [Trophy, 'verde'],
  'Boda de rancho': [Heart, 'rosa'],
  Quinceañera: [Crown, 'rosa'],
  Panadería: [Croissant, 'amarillo'],
  Taquería: [Sandwich, 'naranja'],
  Peluquería: [Scissors, 'morado'],
  Biblioteca: [Library, 'azul'],
  Museo: [Landmark, 'morado'],
  Zoológico: [PawPrint, 'verde'],
  Circo: [Tent, 'rojo'],
  'Feria del pueblo': [FerrisWheel, 'rosa'],
  Aeropuerto: [PlaneTakeoff, 'azul'],
  Avión: [Plane, 'azul'],
  'Central de autobuses': [BusFront, 'naranja'],
  Metro: [TrainFront, 'naranja'],
  Pesero: [BusFront, 'verde'],
  Gasolinera: [Fuel, 'rojo'],
  'Taller mecánico': [Wrench, 'azul'],
  Banco: [Banknote, 'verde'],
  Oficina: [Briefcase, 'azul'],
  Fábrica: [Factory, 'naranja'],
  Granja: [Tractor, 'verde'],
  Rancho: [Fence, 'naranja'],
  Iglesia: [Church, 'amarillo'],
  'Panteón en Día de Muertos': [Flower2, 'naranja'],
  'Posada navideña': [Gift, 'rojo'],
  'Fiesta infantil': [PartyPopper, 'rosa'],
  'Restaurante elegante': [Wine, 'morado'],
  'Cocina económica': [CookingPot, 'naranja'],
  Supermercado: [ShoppingCart, 'verde'],
  Farmacia: [Pill, 'turquesa'],
  Gimnasio: [Dumbbell, 'rojo'],
  Parque: [Trees, 'verde'],
  Campamento: [TentTree, 'verde'],
  'Barco pesquero': [Fish, 'azul'],
  Crucero: [Ship, 'turquesa'],
  Submarino: [Anchor, 'azul'],
  'Estación espacial': [Rocket, 'morado'],
  Laboratorio: [FlaskConical, 'turquesa'],
  'Estación de bomberos': [FireExtinguisher, 'rojo'],
  'Estación de policía': [Shield, 'azul'],
  Cárcel: [Lock, 'morado'],
  Hotel: [Hotel, 'amarillo'],
  Spa: [Bath, 'turquesa'],
  'Estudio de televisión': [Tv, 'morado'],
  'Estación de radio': [Radio, 'naranja'],
  Concierto: [Music, 'rosa'],
  Teatro: [Drama, 'morado'],
  Universidad: [GraduationCap, 'azul'],
  Mina: [Pickaxe, 'naranja'],
  Selva: [TreePalm, 'verde'],
  Pirámide: [Pyramid, 'amarillo'],
  Embajada: [Flag, 'azul'],
  Trajinera: [Sailboat, 'rosa'],
}

/** Ícono y tono de un lugar; si no tiene ilustración propia, un marcador de mapa ámbar. */
export function ilustracion(lugar: string): { Icono: LucideIcon; tono: string } {
  const x = L[lugar]
  return x ? { Icono: x[0], tono: TONO[x[1]] } : { Icono: MapPin, tono: '#f2c46d' }
}
