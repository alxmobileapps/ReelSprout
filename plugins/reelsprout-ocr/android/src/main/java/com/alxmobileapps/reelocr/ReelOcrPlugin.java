package com.alxmobileapps.reelocr;

import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Rect;
import android.util.Base64;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.mlkit.vision.common.InputImage;
import com.google.mlkit.vision.text.Text;
import com.google.mlkit.vision.text.TextRecognition;
import com.google.mlkit.vision.text.TextRecognizer;
import com.google.mlkit.vision.text.latin.TextRecognizerOptions;

/** Reads the text in a picture with ML Kit, on the device. Nothing leaves the phone. */
@CapacitorPlugin(name = "ReelOcr")
public class ReelOcrPlugin extends Plugin {
    private TextRecognizer rec;

    @PluginMethod
    public void detect(PluginCall call) {
        String b64 = call.getString("base64");
        if (b64 == null) { call.reject("No picture"); return; }
        Bitmap bmp;
        try {
            byte[] bytes = Base64.decode(b64, Base64.DEFAULT);
            bmp = BitmapFactory.decodeByteArray(bytes, 0, bytes.length);
        } catch (Exception e) { call.reject("Bad picture"); return; }
        if (bmp == null) { call.reject("Bad picture"); return; }
        if (rec == null) rec = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS);
        final float W = bmp.getWidth(), H = bmp.getHeight();
        rec.process(InputImage.fromBitmap(bmp, 0))
            .addOnSuccessListener(t -> {
                JSArray lines = new JSArray();
                for (Text.TextBlock b : t.getTextBlocks()) {
                    for (Text.Line l : b.getLines()) {
                        Rect r = l.getBoundingBox();
                        if (r == null) continue;
                        JSObject o = new JSObject();
                        o.put("text", l.getText());
                        o.put("conf", l.getConfidence());
                        o.put("x", r.left / W); o.put("y", r.top / H);
                        o.put("w", r.width() / W); o.put("h", r.height() / H);
                        lines.put(o);
                    }
                }
                JSObject res = new JSObject();
                res.put("lines", lines);
                call.resolve(res);
            })
            .addOnFailureListener(e -> call.reject(e.getMessage()));
    }
}
