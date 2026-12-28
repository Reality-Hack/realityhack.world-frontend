import Axios, { AxiosRequestConfig, AxiosError } from 'axios';
import { getAccessToken } from '@/auth/token-store';

export const AXIOS_INSTANCE = Axios.create({
  baseURL: import.meta.env.VITE_BACKEND_URL || 'http://localhost:8000',
  paramsSerializer: {
    indexes: null,
  },
});

AXIOS_INSTANCE.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers = config.headers ?? {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

AXIOS_INSTANCE.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers = config.headers ?? {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/** Multipart body for POST/PUT /uploaded_files/ (Django FileField rejects JSON). */
export function fileUploadRequestToFormData(body: {
  file: Blob;
  claimed?: boolean;
}): FormData {
  const formData = new FormData();
  formData.append('file', body.file);
  if (body.claimed !== undefined) {
    formData.append('claimed', body.claimed ? 'true' : 'false');
  }
  return formData;
}

/** Multipart body for PATCH /uploaded_files/:id/ */
export function patchedFileUploadRequestToFormData(body: {
  file?: Blob;
  claimed?: boolean;
}): FormData {
  const formData = new FormData();
  if (body.file !== undefined) {
    formData.append('file', body.file);
  }
  if (body.claimed !== undefined) {
    formData.append('claimed', body.claimed ? 'true' : 'false');
  }
  return formData;
}

export const customAxios = <T>(
  config: AxiosRequestConfig,
  options?: AxiosRequestConfig,
): Promise<T> => {
  const source = Axios.CancelToken.source();
  const promise = AXIOS_INSTANCE({
    ...config,
    ...options,
    cancelToken: source.token,
  }).then(({ data }) => data);

  // @ts-ignore
  promise.cancel = () => {
    source.cancel('Query was cancelled');
  };

  return promise;
};

// In some case with react-query and swr you want to be able to override the return error type
export type ErrorType<Error> = AxiosError<Error>;

/** Pull a human-readable message out of a DRF error response. */
export function getApiErrorMessage(error: unknown, fallback = 'Something went wrong'): string {
  if (Axios.isAxiosError(error)) {
    const data = error.response?.data;
    if (typeof data === 'string' && data) return data;
    if (data && typeof data === 'object') {
      if (typeof data.detail === 'string') return data.detail;
      // { error: "..." } from views and middleware that don't use DRF's shape
      // (e.g. Gavel sync, event lookup)
      if (typeof data.error === 'string') return data.error;
      // Field errors: { field: ["msg", ...] } or non_field_errors
      for (const [field, value] of Object.entries(data)) {
        const msg = Array.isArray(value) ? value[0] : value;
        if (typeof msg === 'string') {
          return field === 'non_field_errors' || field === '__all__' ? msg : `${field}: ${msg}`;
        }
      }
    }
    return error.message;
  }
  return error instanceof Error ? error.message : String(error ?? fallback);
}

export type BodyType<BodyData> = BodyData;
