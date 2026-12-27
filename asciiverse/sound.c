/* The background music for the terminal edition: one looping Ogg Vorbis
 * file at a time, streamed from disk. A QuickJS module, "civ:sound", made
 * of miniaudio (playback) and stb_vorbis (decoding).
 *
 *   play(path, volume) -> true when it sounds   pause()   resume()   stop() */
#define STB_VORBIS_HEADER_ONLY
#include "miniaudio/stb_vorbis.c"
#define MA_NO_ENCODING
#define MA_NO_GENERATION
#define MA_NO_FLAC
#define MA_NO_MP3
#define MINIAUDIO_IMPLEMENTATION
#include "miniaudio/miniaudio.h"
#undef STB_VORBIS_HEADER_ONLY
#include "miniaudio/stb_vorbis.c"
/* stb_vorbis leaves these behind */
#undef L
#undef C
#undef R

#include "quickjs.h"

static ma_engine engine;
static ma_sound sound;
static int engine_state;        /* 0 not tried, 1 running, -1 no sound here */
static int loaded;

static void unload(void)
{
    if (loaded) ma_sound_uninit(&sound);
    loaded = 0;
}

static JSValue snd_play(JSContext *ctx, JSValueConst self, int argc, JSValueConst *argv)
{
    double volume = 1;
    const char *path = JS_ToCString(ctx, argv[0]);
    if (!path) return JS_EXCEPTION;
    if (JS_ToFloat64(ctx, &volume, argv[1])) { JS_FreeCString(ctx, path); return JS_EXCEPTION; }
    unload();
    if (engine_state == 0)
        engine_state = ma_engine_init(NULL, &engine) == MA_SUCCESS ? 1 : -1;
    if (engine_state == 1 &&
        ma_sound_init_from_file(&engine, path, MA_SOUND_FLAG_STREAM | MA_SOUND_FLAG_NO_SPATIALIZATION,
                                NULL, NULL, &sound) == MA_SUCCESS) {
        loaded = 1;
        ma_sound_set_looping(&sound, MA_TRUE);
        ma_sound_set_volume(&sound, (float)volume);
        ma_sound_start(&sound);
    }
    JS_FreeCString(ctx, path);
    return JS_NewBool(ctx, loaded);
}

static JSValue snd_pause(JSContext *ctx, JSValueConst self, int argc, JSValueConst *argv)
{
    if (loaded) ma_sound_stop(&sound);
    return JS_UNDEFINED;
}

static JSValue snd_resume(JSContext *ctx, JSValueConst self, int argc, JSValueConst *argv)
{
    if (loaded) ma_sound_start(&sound);
    return JS_UNDEFINED;
}

/* Seconds played, for the session log and the tests; -1 with nothing loaded */
static JSValue snd_position(JSContext *ctx, JSValueConst self, int argc, JSValueConst *argv)
{
    float at = -1;
    if (loaded) ma_sound_get_cursor_in_seconds(&sound, &at);
    return JS_NewFloat64(ctx, at);
}

static JSValue snd_stop(JSContext *ctx, JSValueConst self, int argc, JSValueConst *argv)
{
    unload();
    if (engine_state == 1) ma_engine_uninit(&engine);
    engine_state = 0;
    return JS_UNDEFINED;
}

static const JSCFunctionListEntry funcs[] = {
    JS_CFUNC_DEF("play", 2, snd_play),
    JS_CFUNC_DEF("pause", 0, snd_pause),
    JS_CFUNC_DEF("resume", 0, snd_resume),
    JS_CFUNC_DEF("position", 0, snd_position),
    JS_CFUNC_DEF("stop", 0, snd_stop),
};

static int init(JSContext *ctx, JSModuleDef *m)
{
    return JS_SetModuleExportList(ctx, m, funcs, sizeof funcs / sizeof funcs[0]);
}

JSModuleDef *js_init_module_civ_sound(JSContext *ctx, const char *name)
{
    JSModuleDef *m = JS_NewCModule(ctx, name, init);
    if (m) JS_AddModuleExportList(ctx, m, funcs, sizeof funcs / sizeof funcs[0]);
    return m;
}
