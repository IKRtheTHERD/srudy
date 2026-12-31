/** Everything the owner will want to change lives here. */
export const site = {
  name: 'Happy Land',
  url: '',
  location: {
    lat: 35.5334851,
    lng: 45.4170741,
    plusCode: 'GCM8+9RW Sulaymaniyah',
  },
  /** International format, digits only (e.g. 9647701234567). Empty = "coming soon" is shown. */
  whatsapp: { gym: '', gymnastic: '', playground: '' } as Record<ContactFloor, string>,
}
export type FloorId = 'cafe' | 'gym' | 'gymnastic' | 'playground'
export type ContactFloor = Exclude<FloorId, 'cafe'>
export const floors: FloorId[] = ['cafe', 'gym', 'gymnastic', 'playground']
export const mapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${site.location.lat},${site.location.lng}`
