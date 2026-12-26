import { escapeHtml } from '@/util';

/**
 * @param {Object} submenuInfo - submenu info for make template
 *   @param {Locale} locale - Translate text
 *   @param {Function} makeSvgIcon - svg icon generator
 *   @param {Array.<{name: string, label: string, ratio: ?number}>} ratios - the shapes to choose from
 * @returns {string}
 */
export default ({ locale, makeSvgIcon, ratios }) => `
    <ul class="tui-image-editor-submenu-item">
        <li class="tie-crop-preset-button">${ratios
          .map(
            ({ name, label, ratio }, index) => `
            <div class="tui-image-editor-button preset preset-${name}${
              index ? '' : ' active'
            }" data-index="${index}">
                <div>
                    ${makeSvgIcon(['normal', 'active'], ratio ? 'crop' : 'shape-rectangle', true)}
                </div>
                <label> ${escapeHtml(locale.localize(label))} </label>
            </div>`
          )
          .join('')}
        </li>
        <li class="tui-image-editor-partition tui-image-editor-newline">
        </li>
        <li class="tui-image-editor-partition only-left-right">
            <div></div>
        </li>
        <li class="tie-crop-button action">
            <div class="tui-image-editor-button apply">
                ${makeSvgIcon(['normal', 'active'], 'apply')}
                <label>
                    ${locale.localize('Apply')}
                </label>
            </div>
            <div class="tui-image-editor-button cancel">
                ${makeSvgIcon(['normal', 'active'], 'cancel')}
                <label>
                    ${locale.localize('Cancel')}
                </label>
            </div>
        </li>
    </ul>
`;
