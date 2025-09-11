// Simple logging utility for API routes
export class APILogger {
  private static formatMessage(level: string, endpoint: string, message: string): string {
    const timestamp = new Date().toISOString();
    return `[${timestamp}] ${level} [${endpoint}] ${message}`;
  }

  static info(endpoint: string, message: string) {
    console.log(`ℹ️  ${this.formatMessage('INFO', endpoint, message)}`);
  }

  static error(endpoint: string, message: string, error?: any) {
    console.error(`❌ ${this.formatMessage('ERROR', endpoint, message)}`);
    if (error) {
      console.error('Error details:', error);
    }
  }

  static success(endpoint: string, message: string) {
    console.log(`✅ ${this.formatMessage('SUCCESS', endpoint, message)}`);
  }

  static warning(endpoint: string, message: string) {
    console.warn(`⚠️  ${this.formatMessage('WARN', endpoint, message)}`);
  }

  static request(endpoint: string, method: string, params?: any) {
    console.log(`📨 ${this.formatMessage('REQUEST', endpoint, `${method} request`)}${params ? ` - Params: ${JSON.stringify(params)}` : ''}`);
  }

  static response(endpoint: string, status: number, data?: any) {
    const emoji = status >= 200 && status < 300 ? '📤' : '💥';
    console.log(`${emoji} ${this.formatMessage('RESPONSE', endpoint, `Status: ${status}`)}${data ? ` - Data: ${JSON.stringify(data).substring(0, 100)}...` : ''}`);
  }
}
