import {forwardRef} from 'react';
import type {ButtonHTMLAttributes} from 'react';
type Props=ButtonHTMLAttributes<HTMLButtonElement>&{variant?:'outline'|'ghost'};
export const Button=forwardRef<HTMLButtonElement,Props>(function Button({variant,className='',children,...props},ref){
 return <button ref={ref} type="button" {...props} className={'btn '+(variant==='outline'?'btn-outline':variant==='ghost'?'btn-ghost':'btn-primary')+' '+className}>{children}</button>;
});
