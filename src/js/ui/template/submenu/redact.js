export default ({ locale, makeSvgIcon }) => `
    <ul class="tui-image-editor-submenu-item">
        <li class="tie-redact-button">
            <div class="tui-image-editor-button redact-blur">
                <div>${makeSvgIcon(['normal', 'active'], 'redact-blur', true)}</div>
                <label> ${locale.localize('Blur')} </label>
            </div>
            <div class="tui-image-editor-button redact-pixelate">
                <div>${makeSvgIcon(['normal', 'active'], 'redact-pixelate', true)}</div>
                <label> ${locale.localize('Pixelate')} </label>
            </div>
            <div class="tui-image-editor-button redact-solid">
                <div>${makeSvgIcon(['normal', 'active'], 'redact-solid', true)}</div>
                <label> ${locale.localize('Black')} </label>
            </div>
        </li>
    </ul>
`;
