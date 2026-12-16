export const Api = class {
  public static BASE_URL = 'https://airlst.app/api'
  public static API_KEY: string
  public static LOCALE: string = 'de-DE'

  public static setBaseURL(baseURL: string): void {
    this.BASE_URL = baseURL
  }

  public static setApiKey(companyApiKey: string): void {
    this.API_KEY = companyApiKey
  }

  public static setLocale(locale: string): void {
    this.LOCALE = locale
  }

  public static getRequestHeaders(): HeadersInit {
    return {
      'content-type': 'application/json',
      accept: 'application/json',
      'x-api-key': this.API_KEY,
      'accept-language': this.LOCALE,
    }
  }

  /**
   * Sends the request and returns the raw response, for a body that is not JSON (a PDF, for
   * example). The headers of `options` are set onto the default headers, so a caller can send an
   * extra header without losing the API key. A caller header replaces the default header of the
   * same name, in any letter case. `options.headers` can be a plain object, a `Headers` instance or
   * an array of tuples. Throws the response when the status is not 2xx.
   */
  public static async sendRawRequest(
    uri: string,
    options?: RequestInit,
  ): Promise<Response> {
    const headers = new Headers(this.getRequestHeaders())

    new Headers(options?.headers).forEach((value, name) => {
      headers.set(name, value)
    })

    const response = await fetch(this.BASE_URL + uri, {
      ...options,
      headers,
    })

    if (!response.ok) {
      throw response
    }

    return response
  }

  public static async sendRequest<T = ResponseInterface>(
    uri: string,
    options?: RequestInit,
  ): Promise<T> {
    const response = await this.sendRawRequest(uri, options)

    try {
      return await response.json()
    } catch {
      // If JSON parsing fails (empty body), just return
      return {} as T
    }
  }
}

interface ResponseInterface {
  data: any
  meta?: any
}

export interface PaginationInterface {
  per_page: number
  current_page: number
  total_pages: number
  total_entries: number
}
