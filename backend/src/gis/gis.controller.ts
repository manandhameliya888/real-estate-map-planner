import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { demoParcelPolygon, polygonCentroid } from '../common/geo';
import { GeoPoint, GeoPolygon } from '../common/types';

/**
 * Optional county GIS / Regrid-style parcel lookup.
 * Returns a demo authoritative boundary when no API key is configured.
 */
@Controller('gis')
export class GisController {
  @Get('parcel')
  lookup(
    @Query('address') address?: string,
    @Query('lat') lat?: string,
    @Query('lng') lng?: string,
  ) {
    const centroid: GeoPoint = {
      lat: lat ? Number(lat) : 30.2672,
      lng: lng ? Number(lng) : -97.7431,
    };
    // Slightly irregular parcel to exercise flex-plot logic
    const boundary = this.irregularParcel(centroid);
    return {
      source: 'demo-gis',
      provider: process.env.REGRID_API_KEY ? 'regrid' : 'demo',
      address: address || 'Demo Parcel',
      apn: 'DEMO-00-1234',
      centroid,
      boundary,
      acres: 1.76,
      notes: [
        'Google Maps alone does not provide legal parcel lines',
        'Wire REGRID_API_KEY or county GIS endpoint for production boundaries',
      ],
    };
  }

  @Post('parcel/snap')
  snap(@Body() body: { boundary: GeoPolygon }) {
    const centroid = polygonCentroid(body.boundary);
    return {
      centroid,
      boundary: body.boundary,
      snapped: false,
      message: 'Manual polygon accepted; GIS snap available when provider configured',
    };
  }

  private irregularParcel(center: GeoPoint): GeoPolygon {
    // Create a trapezoid-ish parcel in local feet then convert via demo helper offsets
    const base = demoParcelPolygon(center, 340, 250);
    const ring = base.coordinates[0].map((c) => [...c]);
    // Nudge one corner to create a wedge
    if (ring.length >= 4) {
      ring[1][0] += 0.00018;
      ring[2][1] += 0.00012;
    }
    ring[ring.length - 1] = [...ring[0]];
    return { type: 'Polygon', coordinates: [ring] };
  }
}
