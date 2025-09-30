import axios, { AxiosInstance, AxiosRequestConfig } from 'axios';
import { ApiResponse } from '@/types/product';

export abstract class BaseApiIntegration {
  protected client: AxiosInstance;
  protected baseURL: string;
  protected apiKey: string;
  protected source: string;

  constructor(
    baseURL: string,
    apiKey: string,
    source: string,
    timeout = 10000
  ) {
    this.baseURL = baseURL;
    this.apiKey = apiKey;
    this.source = source;

    this.client = axios.create({
      baseURL,
      timeout,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    this.setupInterceptors();
  }

  private setupInterceptors() {
    // Request interceptor for authentication
    this.client.interceptors.request.use(
      (config) => {
        this.addAuthentication(config);
        return config;
      },
      (error) => Promise.reject(error)
    );

    // Response interceptor for error handling
    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        console.error(
          `API Error from ${this.source}:`,
          error.response?.data || error.message
        );
        return Promise.reject(error);
      }
    );
  }

  protected abstract addAuthentication(config: AxiosRequestConfig): void;

  protected async makeRequest<T>(
    endpoint: string,
    config: AxiosRequestConfig = {}
  ): Promise<ApiResponse<T>> {
    try {
      console.log(`🌐 ${this.source}: Making request to ${endpoint}`);

      const response = await this.client.request<T>({
        url: endpoint,
        ...config,
      });

      console.log(
        `✅ ${this.source}: Request successful - Status: ${response.status}`
      );
      console.log(
        `📊 ${this.source}: Response data type:`,
        typeof response.data
      );

      return {
        success: true,
        data: response.data,
        source: this.source,
      };
    } catch (error: any) {
      console.error(`❌ ${this.source}: Request failed:`, {
        message: error.message,
        status: error.response?.status,
        statusText: error.response?.statusText,
        data: error.response?.data,
        url: error.config?.url,
        method: error.config?.method,
      });

      let errorMessage = 'Unknown error';

      if (error.response) {
        // Server responded with error status
        const status = error.response.status;
        const statusText = error.response.statusText;
        const data = error.response.data;

        if (status === 401) {
          errorMessage = 'Authentication failed - Invalid API key';
        } else if (status === 403) {
          errorMessage =
            'Access forbidden - API key may not have permission for this endpoint';
        } else if (status === 429) {
          errorMessage = 'Rate limit exceeded - Too many requests';
        } else if (status === 500) {
          errorMessage = 'Internal server error - SerpAPI service issue';
        } else if (status === 502 || status === 503) {
          errorMessage = 'Service temporarily unavailable - Try again later';
        } else {
          errorMessage = `HTTP ${status}: ${statusText} - ${data?.error || data?.message || 'Server error'}`;
        }
      } else if (error.request) {
        // Request was made but no response received
        errorMessage =
          'Network error - No response from server. Check your internet connection.';
      } else {
        // Something else happened
        errorMessage = error.message || 'Unknown error occurred';
      }

      return {
        success: false,
        error: errorMessage,
        source: this.source,
      };
    }
  }

  protected handleError(error: any, context: string): ApiResponse<never> {
    console.error(`Error in ${this.source} ${context}:`, error);
    return {
      success: false,
      error: error.message || 'Unknown error occurred',
      source: this.source,
    };
  }
}
