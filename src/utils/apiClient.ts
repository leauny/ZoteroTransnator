/**
 * HTTP API 客户端工具
 * 提供统一的 HTTP 请求封装，包含重试、超时、错误处理等功能
 */

/**
 * API 请求选项
 */
export interface ApiRequestOptions {
  /** 请求方法 */
  method?: "GET" | "POST" | "PUT" | "DELETE";

  /** 请求头 */
  headers?: Record<string, string>;

  /** 请求体 */
  body?: any;

  /** 超时时间（毫秒），默认 60000 */
  timeout?: number;

  /** 最大重试次数，默认 3 */
  maxRetries?: number;

  /** 重试延迟（毫秒），默认 1000 */
  retryDelay?: number;

  /** 是否在重试时使用指数退避 */
  exponentialBackoff?: boolean;
}

/**
 * API 响应
 */
export interface ApiResponse<T = any> {
  /** 是否成功 */
  ok: boolean;

  /** HTTP 状态码 */
  status: number;

  /** 响应数据 */
  data?: T;

  /** 错误信息 */
  error?: string;

  /** 响应头 */
  headers?: Headers;
}

/**
 * API 错误类
 */
export class ApiError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
    public response?: any,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/**
 * API 客户端类
 */
export class ApiClient {
  private defaultTimeout = 60000; // 60 秒
  private defaultMaxRetries = 3;
  private defaultRetryDelay = 1000; // 1 秒

  /**
   * 发送 HTTP 请求
   */
  async request<T = any>(
    url: string,
    options: ApiRequestOptions = {},
  ): Promise<ApiResponse<T>> {
    const {
      method = "GET",
      headers = {},
      body,
      timeout = this.defaultTimeout,
      maxRetries = this.defaultMaxRetries,
      retryDelay = this.defaultRetryDelay,
      exponentialBackoff = true,
    } = options;

    let lastError: Error | null = null;
    let attempt = 0;

    while (attempt <= maxRetries) {
      try {
        const response = await this.fetchWithTimeout(
          url,
          {
            method,
            headers: {
              "Content-Type": "application/json",
              ...headers,
            },
            body: body ? JSON.stringify(body) : undefined,
          },
          timeout,
        );

        const data = await this.parseResponse<T>(response);

        return {
          ok: response.ok,
          status: response.status,
          data,
          headers: response.headers,
        };
      } catch (error) {
        lastError = error as Error;
        attempt++;

        // 如果是最后一次尝试或不可重试的错误，直接抛出
        if (attempt > maxRetries || !this.isRetryableError(error)) {
          break;
        }

        // 计算延迟时间（指数退避）
        const delay = exponentialBackoff
          ? retryDelay * Math.pow(2, attempt - 1)
          : retryDelay;

        ztoolkit.log(
          `[ApiClient] Request failed (attempt ${attempt}/${maxRetries + 1}), retrying in ${delay}ms...`,
          error,
        );

        await this.sleep(delay);
      }
    }

    // 所有重试都失败
    const errorMessage = lastError?.message || "Unknown error";
    ztoolkit.log(`[ApiClient] Request failed after ${attempt} attempts`);
    ztoolkit.log(`[ApiClient] Error message: ${errorMessage}`);
    ztoolkit.log(`[ApiClient] Error stack:`, lastError?.stack);
    if (lastError) {
      try {
        ztoolkit.log(
          `[ApiClient] Full error:`,
          JSON.stringify({
            name: lastError.name,
            message: lastError.message,
            stack: lastError.stack,
          }),
        );
      } catch (e) {
        ztoolkit.log(`[ApiClient] Error details:`, lastError.toString());
      }
    }

    return {
      ok: false,
      status: 0,
      error: errorMessage,
    };
  }

  /**
   * GET 请求
   */
  async get<T = any>(
    url: string,
    options: ApiRequestOptions = {},
  ): Promise<ApiResponse<T>> {
    return this.request<T>(url, { ...options, method: "GET" });
  }

  /**
   * POST 请求
   */
  async post<T = any>(
    url: string,
    body?: any,
    options: ApiRequestOptions = {},
  ): Promise<ApiResponse<T>> {
    return this.request<T>(url, { ...options, method: "POST", body });
  }

  /**
   * PUT 请求
   */
  async put<T = any>(
    url: string,
    body?: any,
    options: ApiRequestOptions = {},
  ): Promise<ApiResponse<T>> {
    return this.request<T>(url, { ...options, method: "PUT", body });
  }

  /**
   * DELETE 请求
   */
  async delete<T = any>(
    url: string,
    options: ApiRequestOptions = {},
  ): Promise<ApiResponse<T>> {
    return this.request<T>(url, { ...options, method: "DELETE" });
  }

  /**
   * 带超时的 fetch
   */
  private async fetchWithTimeout(
    url: string,
    options: RequestInit,
    timeout: number,
  ): Promise<Response> {
    ztoolkit.log(`[ApiClient] Fetching: ${url}`);
    ztoolkit.log(`[ApiClient] Method: ${options.method || "GET"}`);
    ztoolkit.log(`[ApiClient] Timeout: ${timeout}ms`);

    // 创建超时 Promise
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => {
        reject(new Error(`Request timeout after ${timeout}ms`));
      }, timeout);
    });

    // 创建 fetch Promise
    const fetchPromise = fetch(url, options);

    try {
      // 使用 Promise.race 实现超时
      const response = await Promise.race([fetchPromise, timeoutPromise]);

      ztoolkit.log(
        `[ApiClient] Response status: ${response.status} ${response.statusText}`,
      );
      return response;
    } catch (error) {
      ztoolkit.log(`[ApiClient] Fetch error:`);
      ztoolkit.log(`[ApiClient] Error name: ${(error as Error).name}`);
      ztoolkit.log(`[ApiClient] Error message: ${(error as Error).message}`);
      throw error;
    }
  }

  /**
   * 解析响应数据
   */
  private async parseResponse<T>(response: Response): Promise<T> {
    const contentType = response.headers.get("content-type");
    ztoolkit.log(`[ApiClient] Response content-type: ${contentType}`);

    if (!response.ok) {
      let errorMessage = `HTTP ${response.status}: ${response.statusText}`;

      try {
        if (contentType?.includes("application/json")) {
          const errorData = await response.json();
          ztoolkit.log(`[ApiClient] Error response data:`, errorData);
          errorMessage =
            (errorData as any).message ||
            (errorData as any).error ||
            errorMessage;
        } else {
          const errorText = await response.text();
          ztoolkit.log(`[ApiClient] Error response text:`, errorText);
          if (errorText) {
            errorMessage = errorText;
          }
        }
      } catch (e) {
        ztoolkit.log(`[ApiClient] Failed to parse error response:`, e);
        // 解析错误响应失败，使用默认错误消息
      }

      throw new ApiError(errorMessage, response.status, response);
    }

    // 解析成功响应
    try {
      if (contentType?.includes("application/json")) {
        const text = await response.text();
        ztoolkit.log(`[ApiClient] Response body length: ${text.length}`);
        if (!text || text.trim().length === 0) {
          ztoolkit.log(`[ApiClient] Warning: Empty response body`);
          throw new Error("Empty response body");
        }
        const data = JSON.parse(text);
        ztoolkit.log(`[ApiClient] Parsed JSON response:`, data);
        return data as T;
      } else {
        const text = await response.text();
        ztoolkit.log(`[ApiClient] Response text length: ${text.length}`);
        return text as any;
      }
    } catch (e) {
      ztoolkit.log(`[ApiClient] Failed to parse response:`, e);
      throw new Error(`Failed to parse response: ${(e as Error).message}`);
    }
  }

  /**
   * 判断错误是否可重试
   */
  private isRetryableError(error: any): boolean {
    // 网络错误、超时错误可重试
    if (error.name === "AbortError") return true;
    if (error.name === "TypeError") return true; // 网络错误通常是 TypeError

    // 5xx 服务器错误可重试
    if (error instanceof ApiError && error.statusCode) {
      return error.statusCode >= 500 && error.statusCode < 600;
    }

    // 429 Too Many Requests 可重试
    if (error instanceof ApiError && error.statusCode === 429) {
      return true;
    }

    return false;
  }

  /**
   * 延迟函数
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

/**
 * 创建 API 客户端实例
 */
export function createApiClient(): ApiClient {
  return new ApiClient();
}

/**
 * 默认的 API 客户端实例
 */
export const apiClient = createApiClient();
