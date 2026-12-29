import { outfitFromQuery, figureSvg } from '@/lib/figure';

// The fitting-room model wearing an outfit, as an image: /look?top=tee.f5f5f0&bottom=jeans.2d3f5a&shoes=sneaker.ffffff
// Used as the product picture for styling-studio looks, so cards, the cart and the dashboard all show the same model.
export function GET(req) {
  const o = outfitFromQuery(new URL(req.url).searchParams);
  return new Response(figureSvg(o), {
    headers: {
      'content-type': 'image/svg+xml; charset=utf-8',
      'cache-control': process.env.NODE_ENV === 'production' ? 'public, max-age=31536000, immutable' : 'no-store',
    },
  });
}
