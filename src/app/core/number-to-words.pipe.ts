import { Pipe, PipeTransform } from '@angular/core';
import { amountToWords } from './words';

@Pipe({ name: 'numberToWords' })
export class NumberToWordsPipe implements PipeTransform {
  transform(amountMinor: number | null | undefined, currencyCode = 'NGN'): string {
    return amountToWords(amountMinor, currencyCode);
  }
}
