package ar.com.linkshop.conquista;

import android.Manifest;
import android.content.Context;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.Build;
import android.os.SystemClock;

import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

/**
 * Contador de pasos del celular (sensor de hardware). Sirve para distinguir un trote
 * (hay pasos) de un auto o una moto (no hay pasos), incluso con la pantalla apagada.
 */
@CapacitorPlugin(
    name = "Steps",
    permissions = { @Permission(strings = { Manifest.permission.ACTIVITY_RECOGNITION }, alias = "activity") }
)
public class StepsPlugin extends Plugin implements SensorEventListener {
    private SensorManager sm;
    private Sensor counter;
    private boolean listening = false;
    private double steps = -1;          // acumulado del sensor (desde que se prendió el celular)
    private long at = 0;                // cuándo llegó el último dato (ms, reloj del sistema)

    @Override
    public void load() {
        sm = (SensorManager) getContext().getSystemService(Context.SENSOR_SERVICE);
        counter = sm != null ? sm.getDefaultSensor(Sensor.TYPE_STEP_COUNTER) : null;
    }

    private boolean needsPermission() {
        return Build.VERSION.SDK_INT >= 29 && getPermissionState("activity") != PermissionState.GRANTED;
    }

    @PluginMethod
    public void start(PluginCall call) {
        if (counter == null) { JSObject r = new JSObject(); r.put("available", false); r.put("reason", "sin sensor"); call.resolve(r); return; }
        if (needsPermission()) { requestPermissionForAlias("activity", call, "permCallback"); return; }
        begin(call);
    }

    @PermissionCallback
    private void permCallback(PluginCall call) {
        if (needsPermission()) { JSObject r = new JSObject(); r.put("available", false); r.put("reason", "sin permiso"); call.resolve(r); return; }
        begin(call);
    }

    private void begin(PluginCall call) {
        if (!listening) {
            // latencia máxima 5 s: el sensor junta pasos y los entrega en tandas, sin gastar batería
            listening = sm.registerListener(this, counter, SensorManager.SENSOR_DELAY_NORMAL, 5_000_000);
        }
        JSObject r = new JSObject(); r.put("available", listening); if (!listening) r.put("reason", "no se pudo iniciar");
        call.resolve(r);
    }

    @PluginMethod
    public void get(PluginCall call) {
        JSObject r = new JSObject();
        r.put("available", listening);
        r.put("steps", steps);
        r.put("age", at == 0 ? -1 : SystemClock.elapsedRealtime() - at);
        call.resolve(r);
    }

    @PluginMethod
    public void stop(PluginCall call) {
        if (listening) { sm.unregisterListener(this); listening = false; }
        call.resolve();
    }

    @Override
    public void onSensorChanged(SensorEvent e) {
        steps = e.values[0];
        at = SystemClock.elapsedRealtime();
    }

    @Override
    public void onAccuracyChanged(Sensor s, int a) {}

    @Override
    protected void handleOnDestroy() {
        if (listening && sm != null) sm.unregisterListener(this);
    }
}
