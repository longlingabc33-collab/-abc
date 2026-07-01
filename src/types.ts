/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum CakeStyle {
  VINTAGE_COQUETTE = 'vintage_coquette', // 专属复古手绘花瓣缎带款
  DREAMY_GARDEN = 'dreamy_garden',       // 梦幻乡村花园花卉款
  MOONLIGHT_WISH = 'moonlight_wish',     // 星月夜语星空极光款
  SWEET_PARTY = 'sweet_party',           // 甜心马卡龙派对气球款
}

export enum MusicStyle {
  MUSIC_BOX = 'music_box',   // 八音盒
  COZY_PIANO = 'cozy_piano', // 温馨钢琴
  CHIPTUNE = 'chiptune',     // 8-Bit 复古
  SILENT = 'silent',         // 静音
}

export interface BlessingConfig {
  toName: string;            // 寿星姓名
  fromName?: string;         // 送祝福人
  message: string;           // 祝福语
  cakeStyle: CakeStyle;      // 蛋糕款式
  musicStyle: MusicStyle;    // 音乐风格
  candleCount: number;       // 蜡烛数量 (一般 1 到 10，代表许愿烛)
  customMediaUrl?: string;   // 自定义图片/视频 URL
  customMediaType?: 'image' | 'video'; // 自定义媒体类型
}

export interface AIRequest {
  toName: string;
  relationship: string;      // 关系 (朋友、恋人、父母、小辈、同事等)
  tone: string;              // 语气风格 (温馨、搞笑、诗意、真诚、搞怪)
  hobbies?: string;          // 兴趣爱好/关键词
}

export interface AIResponse {
  success: boolean;
  message: string;
  error?: string;
}
