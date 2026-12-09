import { Pipe, PipeTransform } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

/**
 * Trusts HTML written by the tenant editors in the dashboard (articles, album notes).
 * Script tags and inline event handlers are removed first.
 */
@Pipe({ name: 'mlSafeHtml', standalone: true })
export class SafeHtmlPipe implements PipeTransform {
  constructor(private readonly sanitizer: DomSanitizer) {}

  transform(html: string | null | undefined): SafeHtml {
    const cleaned = (html || '')
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
      .replace(/(href|src)\s*=\s*(["'])\s*javascript:[^"']*\2/gi, '$1="#"');
    return this.sanitizer.bypassSecurityTrustHtml(cleaned);
  }
}
