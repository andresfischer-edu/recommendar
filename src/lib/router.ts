export interface RouteState {
  view: string;
  param?: string;
}

export function parseLocationToRoute(pathname: string, search: string = ''): RouteState {
  // Normalize pathname: remove trailing redundant slashes (except '/')
  let p = pathname;
  try {
    // decode each segment
    p = p
      .split('/')
      .map((seg) => {
        try {
          return decodeURIComponent(seg);
        } catch {
          return seg;
        }
      })
      .join('/');
  } catch {
    // keep as is
  }
  // remove trailing redundant slashes
  if (p.length > 1 && p.endsWith('/')) {
    p = p.replace(/\/+$/, '');
  }

  const sp = new URLSearchParams(search);

  // helper to get slug from a matched pattern
  // Route mapping
  if (p === '/' || p === '/auth/callback') return { view: 'home' };
  if (p === '/about' || p === '/acerca') return { view: 'about' };
  if (p === '/search' || p === '/explore' || p === '/explorar') {
    const cleanSp = new URLSearchParams();
    for (const key of ['q', 'branch', 'city']) {
      const v = sp.get(key);
      if (v !== null) cleanSp.set(key, v);
    }
    return { view: 'search', param: cleanSp.toString() || undefined };
  }

  // recommend routes: /es/p/:slug/recommend, /p/:slug/recommend, /recommend/:slug
  let m = p.match(/^\/(?:es\/p|p)\/([^/]+)\/recommend$/);
  if (m) {
    const slug = m[1];
    const role = sp.get('role');
    if (role) return { view: 'recommend', param: `${slug}?role=${encodeURIComponent(role)}` };
    return { view: 'recommend', param: slug };
  }
  m = p.match(/^\/recommend\/([^/]+)$/);
  if (m) {
    const slug = m[1];
    const role = sp.get('role');
    if (role) return { view: 'recommend', param: `${slug}?role=${encodeURIComponent(role)}` };
    return { view: 'recommend', param: slug };
  }

  // profile routes
  m = p.match(/^\/(?:es\/p|p)\/([^/]+)$/);
  if (m) return { view: 'profile', param: m[1] };
  m = p.match(/^\/(?:profile|person)\/([^/]+)$/);
  if (m) return { view: 'profile', param: m[1] };

  if (p === '/places' || p === '/establecimientos') return { view: 'places' };

  m = p.match(/^\/(?:es\/)?place\/([^/]+)$/);
  if (m) return { view: 'place', param: m[1] };

  if (p === '/claim' || p === '/reclamar') return { view: 'claim' };
  m = p.match(/^\/(?:claim|reclamar)\/([^/]+)$/);
  if (m) return { view: 'claim', param: m[1] };

  if (p === '/dispute' || p === '/disputa') return { view: 'dispute' };
  m = p.match(/^\/(?:dispute|disputa)\/([^/]+)$/);
  if (m) return { view: 'dispute', param: m[1] };

  if (p === '/register' || p === '/nuevo-profesional') return { view: 'register' };

  if (p === '/dashboard') return { view: 'dashboard', param: sp.get('tab') || undefined };
  m = p.match(/^\/dashboard\/([^/]+)$/);
  if (m) return { view: 'dashboard', param: m[1] };

  if (p === '/admin') return { view: 'admin' };

  if (p === '/derecho-al-olvido' || p === '/olvido') return { view: 'derecho-al-olvido' };

  return { view: 'home' };
}

export function buildUrlFromRoute(route: RouteState, currentSearch: string = ''): string {
  const cs = new URLSearchParams(currentSearch);
  const dbg = cs.has('dbg');

  const view = route.view;
  let url = '/';

  switch (view) {
    case 'home':
      url = '/';
      break;
    case 'about':
      url = '/about';
      break;
    case 'search':
    case 'explore': {
      if (route.param) {
        let qs: URLSearchParams;
        if (route.param.includes('=')) {
          qs = new URLSearchParams(route.param);
        } else {
          qs = new URLSearchParams({ q: route.param });
        }
        const s = qs.toString();
        url = s ? `/search?${s}` : '/search';
      } else {
        url = '/search';
      }
      break;
    }
    case 'profile':
    case 'person':
      url = route.param ? `/es/p/${encodeURIComponent(route.param)}` : '/search';
      break;
    case 'recommend': {
      const [rawSlug, rawQuery] = (route.param || '').split('?');
      if (!rawSlug) {
        url = '/search';
        break;
      }
      let base = `/es/p/${encodeURIComponent(rawSlug)}/recommend`;
      if (rawQuery) {
        const rqs = new URLSearchParams(rawQuery);
        const role = rqs.get('role');
        if (role) {
          base += `?role=${encodeURIComponent(role)}`;
        }
      }
      url = base;
      break;
    }
    case 'places':
      url = '/places';
      break;
    case 'place':
      url = route.param ? `/place/${encodeURIComponent(route.param)}` : '/places';
      break;
    case 'claim':
      url = route.param ? `/claim/${encodeURIComponent(route.param)}` : '/claim';
      break;
    case 'dispute':
      url = route.param ? `/dispute/${encodeURIComponent(route.param)}` : '/dispute';
      break;
    case 'register':
      url = '/register';
      break;
    case 'dashboard':
      url =
        route.param && route.param !== 'overview'
          ? `/dashboard/${encodeURIComponent(route.param)}`
          : '/dashboard';
      break;
    case 'admin':
      url = '/admin';
      break;
    case 'derecho-al-olvido':
    case 'olvido':
      url = '/derecho-al-olvido';
      break;
    default:
      url = '/';
  }

  // preserve dbg
  if (dbg) {
    // ensure dbg=1 in query
    if (url.includes('?')) {
      const u = new URL(url, 'http://x');
      if (!u.searchParams.has('dbg')) u.searchParams.set('dbg', '1');
      url = u.pathname + (u.search ? u.search : '');
    } else {
      url = `${url}?dbg=1`;
    }
  }

  return url;
}

export function getRouteDocumentTitle(route: RouteState, context?: { personName?: string; placeName?: string }): string {
  switch (route.view) {
    case 'profile':
      return context?.personName ? `${context.personName} — Perfil Verificado | Recommend.ar` : 'Perfil Profesional | Recommend.ar';
    case 'recommend':
      return context?.personName ? `Recomendar a ${context.personName} | Recommend.ar` : 'Emitir Recomendación | Recommend.ar';
    case 'place':
      return context?.placeName ? `${context.placeName} — Establecimiento | Recommend.ar` : 'Establecimiento | Recommend.ar';
    case 'places':
      return 'Directorio de Establecimientos | Recommend.ar';
    case 'search':
    case 'explore':
      return 'Explorar Profesionales Verificados | Recommend.ar';
    case 'claim':
      return 'Reclamar Perfil Profesional | Recommend.ar';
    case 'dispute':
      return 'Disputa de Titularidad | Recommend.ar';
    case 'register':
      return 'Registro de Nuevo Profesional | Recommend.ar';
    case 'dashboard':
      return 'Mi Panel | Recommend.ar';
    case 'admin':
      return 'Panel de Administración | Recommend.ar';
    case 'derecho-al-olvido':
    case 'olvido':
      return 'Derecho al Olvido | Recommend.ar';
    case 'about':
      return 'Acerca de Recommend.ar';
    default:
      return 'Recommend.ar — Identidad y Reputación Profesional';
  }
}
