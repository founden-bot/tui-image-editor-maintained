/// <reference path="./editor.d.ts" />
import * as React from "react";

type Heard = (...args: any[]) => void;

export interface ImageEditorProps extends tuiImageEditor.IOptions {
  className?: string;
  style?: React.CSSProperties;
  id?: string;
  onAddText?: Heard;
  onMousedown?: Heard;
  onObjectActivated?: (props: tuiImageEditor.IObjectProps) => void;
  onObjectAdded?: (props: tuiImageEditor.IObjectProps) => void;
  onObjectModified?: Heard;
  onObjectMoved?: (props: tuiImageEditor.IObjectProps) => void;
  onObjectRemoved?: (props: tuiImageEditor.IObjectProps) => void;
  onObjectRotated?: (props: tuiImageEditor.IObjectProps) => void;
  onObjectScaled?: (props: tuiImageEditor.IObjectProps) => void;
  onRedoStackChanged?: (length: number) => void;
  onSelectionCleared?: Heard;
  onSelectionCreated?: Heard;
  onTextChanged?: Heard;
  onTextEditing?: Heard;
  onUndoStackChanged?: (length: number) => void;
}

/** The same component as @toast-ui/react-image-editor, for React 17, 18 and 19. */
declare class ImageEditor extends React.Component<ImageEditorProps> {
  getInstance(): tuiImageEditor.ImageEditor;
  getRootElement(): HTMLDivElement;
}
export default ImageEditor;
export { ImageEditor };
