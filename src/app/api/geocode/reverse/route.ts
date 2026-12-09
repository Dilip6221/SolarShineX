import { NextResponse } from "next/server";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const latStr = searchParams.get("lat");
    const lngStr = searchParams.get("lng");

    if (!latStr || !lngStr) {
      return NextResponse.json(
        { error: "Latitude and Longitude parameters are required" },
        { status: 400 }
      );
    }

    const lat = parseFloat(latStr);
    const lng = parseFloat(lngStr);

    if (isNaN(lat) || isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return NextResponse.json(
        { error: "Invalid coordinates provided" },
        { status: 400 }
      );
    }

    let formattedAddress = "";
    let city = "";
    let pincode = "";

    // 1. Try OpenStreetMap Nominatim with 4-second timeout
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4000);

      const nomRes = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&addressdetails=1`,
        {
          headers: {
            "User-Agent": "SolarShineX-App/1.0 (contact@solarshinex.com)",
            "Accept-Language": "en",
          },
          signal: controller.signal,
        }
      );
      clearTimeout(timeoutId);

      if (nomRes.ok) {
        const nomData = await nomRes.json();
        if (nomData && nomData.address) {
          const a = nomData.address;
          const parts: string[] = [];

          // Road / Building / Neighbourhood
          if (a.road || a.pedestrian || a.street) parts.push(a.road || a.pedestrian || a.street);
          if (a.suburb || a.neighbourhood || a.residential) {
            const area = a.suburb || a.neighbourhood || a.residential;
            if (!parts.includes(area)) parts.push(area);
          }
          if (a.city_district && !parts.includes(a.city_district)) parts.push(a.city_district);

          // City / Town
          city = a.city || a.town || a.village || a.county || "";
          if (city && !parts.includes(city)) parts.push(city);

          // State
          if (a.state && !parts.includes(a.state)) parts.push(a.state);

          // Pincode
          pincode = a.postcode || "";
          if (pincode && !parts.includes(pincode)) parts.push(pincode);

          formattedAddress = parts.join(", ");
        }
      }
    } catch (nomErr) {
      console.warn("Nominatim reverse geocode fallback:", nomErr);
    }

    // 2. Fallback to BigDataCloud if Nominatim failed or returned empty
    if (!formattedAddress) {
      try {
        const bdcRes = await fetch(
          `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`
        );
        if (bdcRes.ok) {
          const bdcData = await bdcRes.json();
          const parts: string[] = [];

          if (bdcData.locality) parts.push(bdcData.locality);
          if (bdcData.city && bdcData.city !== bdcData.locality) parts.push(bdcData.city);
          if (bdcData.principalSubdivision) parts.push(bdcData.principalSubdivision);
          if (bdcData.postcode) parts.push(bdcData.postcode);

          city = bdcData.city || bdcData.locality || "";
          pincode = bdcData.postcode || "";
          formattedAddress = parts.join(", ");
        }
      } catch (bdcErr) {
        console.warn("BigDataCloud fallback error:", bdcErr);
      }
    }

    // 3. Fallback to raw coordinates if both services failed
    if (!formattedAddress) {
      formattedAddress = `GPS Location (${lat.toFixed(5)}, ${lng.toFixed(5)})`;
    }

    return NextResponse.json({
      success: true,
      address: formattedAddress,
      city,
      pincode,
      latitude: lat,
      longitude: lng,
      mapsUrl: `https://www.google.com/maps?q=${lat},${lng}`,
    });
  } catch (error: any) {
    if (error?.digest === "NEXT_PRERENDER_INTERRUPTED") {
      throw error;
    }
    console.error("Geocoding API error:", error);
    return NextResponse.json(
      { error: "Failed to resolve coordinates to address", details: error.message },
      { status: 500 }
    );
  }
}
