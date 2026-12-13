import type {Domain} from '@/lib/content';
import {coverArt,signature} from '@/lib/cover-art';

export function EditionCover({scope,period}:{scope:Domain|'all';period:string}){
  return <div className="book-stage" aria-hidden="true">
    <div className="book">
      <b>世界观察</b><span>知域 ATLAS　/　{period}</span>
      <div dangerouslySetInnerHTML={{__html:coverArt(scope)}}/>
      <i dangerouslySetInnerHTML={{__html:signature}}/>
    </div>
  </div>;
}
