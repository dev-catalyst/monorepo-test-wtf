import { LogLevel, ConsoleLogger as NestConsoleLogger } from '@nestjs/common';
import { ClsServiceManager } from 'nestjs-cls';

export class ConsoleLogger extends NestConsoleLogger {
  private ns = 'Nest';

  get namespace() {
    return this.ns;
  }

  public setNamespace(nameSpace: string) {
    // Remove scope from nameSpace
    nameSpace = nameSpace.replace(/@.*\//, '');
    const splitNs = nameSpace.split('-');
    const nsFirstLetters = splitNs.map((ns) => {
      return ns[0].toUpperCase();
    });

    this.ns = nsFirstLetters.join('');

    return this;
  }

  protected override formatPid(pid: number) {
    const podName = process.env['HOSTNAME'];
    if (podName) {
      const shortName = podName.split('-').pop();
      return `[${this.ns}] ${shortName} - `;
    }

    return `[${this.ns}] ${pid} - `;
  }

  protected override formatMessage(
    logLevel: LogLevel,
    message: unknown,
    pidMessage: string,
    formattedLogLevel: string,
    contextMessage: string,
    timestampDiff: string,
  ): string {
    const cls = ClsServiceManager.getClsService();
    const requestId = cls.getId();
    if (requestId) {
      message = `${message} { requestId: "${requestId}" }`;
    }
    return super.formatMessage(
      logLevel,
      message,
      pidMessage,
      formattedLogLevel,
      contextMessage,
      timestampDiff,
    );
  }
}
