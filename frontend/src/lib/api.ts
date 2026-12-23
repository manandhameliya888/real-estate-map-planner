import type { DealStatus, FinanceInputs, PlanScheme,
  GeoPoint,
  GeoPolygon,
  PlanElement,
  ProjectDocument,
  ProjectMetrics,
  SiteParams,
  UnitTypology,
  ZoningPreset,
} from './types';
import { useAuth, type AuthUser } from './auth';

export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

async function send(path: string, init: RequestInit = {}): Promise<Response> {
  const token = useAuth.getState().token;
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(init.headers || {}),
      },
    });
  } catch {
    throw new ApiError(`Cannot reach the PlotPlanner API at ${API_URL}. Is the backend running?`, 0);
  }

  if (res.status === 401 && token) {
    // Session expired: clear it and send the user back to login
    useAuth.getState().logout();
    if (typeof window !== 'undefined' && window.location.pathname.startsWith('/app')) {
      window.location.href = `/login?next=${encodeURIComponent(window.location.pathname)}`;
    }
  }
  if (!res.ok) {
    let message = res.statusText;
    try {
      const body = await res.json();
      message = Array.isArray(body.message) ? body.message.join('. ') : body.message || message;
    } catch {
      /* not JSON */
    }
    throw new ApiError(message, res.status);
  }
  return res;
}

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  return (await send(path, init)).json() as Promise<T>;
}

type Session = { token: string; user: AuthUser };

export type ProjectPatch = Partial<{
  autoPlan: boolean;
  finance: FinanceInputs;
  schemes: PlanScheme[];
  status: DealStatus;
  name: string;
  address: string;
  boundary: GeoPolygon;
  centroid: GeoPoint;
  params: SiteParams;
  typologies: UnitTypology[];
  elements: PlanElement[];
}>;

export const api = {
  signup: (body: { name: string; email: string; password: string }) =>
    req<Session>('/auth/signup', { method: 'POST', body: JSON.stringify(body) }),
  login: (body: { email: string; password: string }) =>
    req<Session>('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  me: () => req<AuthUser>('/auth/me'),

  listProjects: () => req<ProjectDocument[]>('/projects'),
  getProject: (id: string) => req<ProjectDocument>(`/projects/${id}`),
  createProject: (body: {
    name: string;
    address?: string;
    boundary?: GeoPolygon;
    centroid?: GeoPoint;
    params?: SiteParams;
    typologies?: UnitTypology[];
  }) => req<ProjectDocument>('/projects', { method: 'POST', body: JSON.stringify(body) }),
  updateProject: (id: string, body: ProjectPatch) =>
    req<ProjectDocument>(`/projects/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  deleteProject: (id: string) => req<{ ok: boolean }>(`/projects/${id}`, { method: 'DELETE' }),

  generateLayout: (body: {
    boundary: GeoPolygon;
    centroid: GeoPoint;
    params: SiteParams;
    typologies: UnitTypology[];
  }) =>
    req<{ elements: PlanElement[]; metrics: ProjectMetrics; source: 'claude' | 'heuristic' }>(
      '/layout/generate',
      { method: 'POST', body: JSON.stringify(body) },
    ),

  zoningPresets: () => req<ZoningPreset[]>('/zoning/presets'),

  /** Fetches the PDF with the auth header, then triggers a browser download. */
  downloadPdf: async (projectId: string, fileName: string) => {
    const res = await send(`/export/${projectId}/pdf`);
    const url = URL.createObjectURL(await res.blob());
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  },
};
