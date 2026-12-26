import { MAJOR_MARKETS } from './community-markets.mjs';

export const DETAIL_PHOTO_TOP = 40;

export const DETAIL_EXTRA_FIELDS = [
  'PublicRemarks', 'VirtualTourURLUnbranded',
  'BedroomsAboveGrade', 'BedroomsBelowGrade', 'BathroomsFull', 'BathroomsHalf',
  'LivingAreaRange', 'BuildingAreaTotal', 'AboveGradeFinishedArea', 'ApproximateAge', 'YearBuilt',
  'ArchitecturalStyle', 'StructureType',
  'LotWidth', 'LotDepth', 'LotSizeArea', 'LotSizeUnits', 'LotSizeDimensions', 'FrontageLength',
  'Zoning', 'ZoningDescription',
  'TaxAnnualAmount', 'TaxYear', 'AssociationFee', 'AssociationFeeIncludes',
  'OriginalListPrice', 'ListingContractDate', 'OriginalEntryTimestamp', 'DaysOnMarket', 'PossessionDetails',
  'GarageSpaces', 'GarageType', 'ParkingTotal', 'ParkingSpaces',
  'Basement', 'Heating', 'HeatType', 'HeatSource', 'Cooling', 'Sewer', 'WaterSource',
  'WaterfrontYN', 'WaterBodyName', 'FireplaceYN', 'PoolFeatures', 'ExteriorFeatures', 'InteriorFeatures',
  'Appliances', 'Flooring', 'CrossStreet', 'CountyOrParish',
];

export const CARD_SELECT_FIELDS = [
  'ListingKey', 'ListingId', 'StandardStatus', 'MlsStatus', 'TransactionType', 'PropertyType',
  'PropertySubType', 'ListPrice', 'UnparsedAddress', 'StreetNumber', 'StreetName', 'City', 'CityRegion', 'PostalCode',
  'BedroomsTotal', 'BathroomsTotalInteger',
  'ListOfficeName', 'ListAgentFullName', 'InternetEntireListingDisplayYN', 'InternetAddressDisplayYN',
  'ModificationTimestamp', 'Latitude', 'Longitude',
];

export const DETAIL_SELECT = [...CARD_SELECT_FIELDS, ...DETAIL_EXTRA_FIELDS].join(',');

function text(value) {
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  if (Array.isArray(value)) return value.map(text).filter(Boolean).join(', ');
  return '';
}

function numberOrNull(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && /^-?\d+(\.\d+)?$/.test(value.trim())) return Number(value);
  return null;
}

function yesNo(value) {
  if (value === true || value === 'true' || value === 'Yes' || value === 'Y') return 'Yes';
  if (value === false || value === 'false' || value === 'No' || value === 'N') return 'No';
  return '';
}

function safeHttps(value) {
  const url = text(value);
  if (!url.startsWith('https://') || url.length > 500 || /[\s<>"']/.test(url)) return '';
  return url;
}

function dateOnly(value) {
  const raw = text(value);
  if (/^\d{4}-\d{2}-\d{2}/.test(raw)) return raw.slice(0, 10);
  return '';
}

export function detailFieldsFromRow(row = {}) {
  return {
    publicRemarks: text(row.PublicRemarks),
    virtualTourUrl: safeHttps(row.VirtualTourURLUnbranded),
    bedroomsAboveGrade: numberOrNull(row.BedroomsAboveGrade),
    bedroomsBelowGrade: numberOrNull(row.BedroomsBelowGrade),
    bathroomsFull: numberOrNull(row.BathroomsFull),
    bathroomsHalf: numberOrNull(row.BathroomsHalf),
    livingAreaRange: text(row.LivingAreaRange),
    buildingAreaTotal: numberOrNull(row.BuildingAreaTotal),
    aboveGradeFinishedArea: numberOrNull(row.AboveGradeFinishedArea),
    approximateAge: text(row.ApproximateAge),
    yearBuilt: numberOrNull(row.YearBuilt),
    architecturalStyle: text(row.ArchitecturalStyle),
    structureType: text(row.StructureType),
    lotWidth: numberOrNull(row.LotWidth),
    lotDepth: numberOrNull(row.LotDepth),
    lotSizeArea: numberOrNull(row.LotSizeArea),
    lotSizeUnits: text(row.LotSizeUnits),
    lotSizeDimensions: text(row.LotSizeDimensions),
    frontageLength: text(row.FrontageLength) || (numberOrNull(row.FrontageLength) == null ? '' : String(row.FrontageLength)),
    zoning: text(row.Zoning),
    zoningDescription: text(row.ZoningDescription),
    taxAnnualAmount: numberOrNull(row.TaxAnnualAmount),
    taxYear: numberOrNull(row.TaxYear),
    associationFee: numberOrNull(row.AssociationFee),
    associationFeeIncludes: text(row.AssociationFeeIncludes),
    originalListPrice: numberOrNull(row.OriginalListPrice),
    listingContractDate: dateOnly(row.ListingContractDate),
    originalEntryTimestamp: text(row.OriginalEntryTimestamp),
    daysOnMarket: numberOrNull(row.DaysOnMarket),
    possessionDetails: text(row.PossessionDetails),
    garageSpaces: numberOrNull(row.GarageSpaces),
    garageType: text(row.GarageType),
    parkingTotal: numberOrNull(row.ParkingTotal),
    parkingSpaces: numberOrNull(row.ParkingSpaces),
    basement: text(row.Basement),
    heating: text(row.Heating),
    heatType: text(row.HeatType),
    heatSource: text(row.HeatSource),
    cooling: text(row.Cooling),
    sewer: text(row.Sewer),
    waterSource: text(row.WaterSource),
    waterfront: yesNo(row.WaterfrontYN),
    waterBodyName: text(row.WaterBodyName),
    fireplace: yesNo(row.FireplaceYN),
    poolFeatures: text(row.PoolFeatures),
    exteriorFeatures: text(row.ExteriorFeatures),
    interiorFeatures: text(row.InteriorFeatures),
    appliances: text(row.Appliances),
    flooring: text(row.Flooring),
    crossStreet: text(row.CrossStreet),
    cityRegion: text(row.CityRegion),
    countyOrParish: text(row.CountyOrParish),
    postalCode: text(row.PostalCode),
  };
}

export function mapListingRooms(rows) {
  const list = Array.isArray(rows) ? rows : [];
  return list.map(row => {
    if (!row || typeof row !== 'object') return null;
    const name = text(row.RoomType || row.RoomName || row.RoomDescription);
    const level = text(row.RoomLevel || row.Level);
    const length = numberOrNull(row.RoomLength);
    const width = numberOrNull(row.RoomWidth);
    const dimensions = text(row.RoomDimensions) || (length != null && width != null ? length + ' x ' + width : '');
    if (!name && !dimensions) return null;
    return {
      name: name || 'Room',
      level: level || 'Level not reported',
      dimensions: dimensions || 'Dimensions not reported',
      description: text(row.RoomDescription),
    };
  }).filter(Boolean).slice(0, 40);
}

export function mapOpenHouses(rows, today = '') {
  const list = Array.isArray(rows) ? rows : [];
  return list.map(row => {
    if (!row || typeof row !== 'object') return null;
    const date = dateOnly(row.OpenHouseDate || row.OpenHouseStartTime);
    if (!date) return null;
    if (today && date < today) return null;
    const start = text(row.OpenHouseStartTime);
    const end = text(row.OpenHouseEndTime);
    return {
      date,
      start: start.includes('T') ? start.slice(11, 16) : start,
      end: end.includes('T') ? end.slice(11, 16) : end,
      remarks: text(row.OpenHouseRemarks),
    };
  }).filter(Boolean).slice(0, 12);
}

export function communityHref(city, region) {
  const wanted = [region, city].map(value => text(value).toLowerCase()).filter(Boolean);
  for (const name of wanted) {
    for (const market of MAJOR_MARKETS) {
      const hit = (market.submarkets || []).find(item => item.name.toLowerCase() === name);
      if (hit) return { href: hit.href, label: hit.name };
      if (market.name.toLowerCase() === name) return { href: market.href, label: market.name };
    }
  }
  if (text(city)) return { href: '/listings/?city=' + encodeURIComponent(text(city)), label: text(city) };
  return { href: '/listings/', label: 'Listings' };
}

export function soldPriceDelta(soldPrice, listPrice) {
  if (soldPrice == null || listPrice == null) return null;
  const delta = Math.round(soldPrice - listPrice);
  if (delta === 0) return { amount: 0, label: 'Sold at asking' };
  const money = new Intl.NumberFormat('en-CA', { style: 'currency', currency: 'CAD', maximumFractionDigits: 0 }).format(Math.abs(delta));
  return {
    amount: delta,
    label: delta > 0 ? 'Sold ' + money + ' over asking' : 'Sold ' + money + ' under asking',
  };
}

export function detailSelectRejected(message) {
  return /select|property|field|could not find|unknown|invalid/i.test(String(message || ''));
}
