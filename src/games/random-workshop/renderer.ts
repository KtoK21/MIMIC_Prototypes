import { BaseRenderer } from '../../engine/base-renderer';
import './style.css';

export class RandomWorkshopRenderer extends BaseRenderer {
  protected getGameTitle(): string { return '무작위 정비소'; }
  protected getGameSubtitle(): string { return '최대한 오래 살아남아라'; }
}
