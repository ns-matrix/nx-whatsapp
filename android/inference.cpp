#include <jni.h>
#include <llama.h>
#include <vector>
#include <string>
#include <atomic>
#include <memory>
#include <mutex>
#include <algorithm>

static llama_model *model=nullptr;
static llama_context *ctx=nullptr;
static std::atomic<bool> cancelled(false);
static std::mutex guard;
static std::once_flag init;
static void release(){
    if(ctx) llama_free(ctx);
    if(model) llama_model_free(model);
    ctx=nullptr; model=nullptr;
}
#define NX_JNI extern "C" JNIEXPORT
NX_JNI void JNICALL Java_com_nxmatrix_agent_LocalAI_cancelNative(JNIEnv*,jclass){
    cancelled.store(true);
}
NX_JNI void JNICALL Java_com_nxmatrix_agent_LocalAI_closeNative(JNIEnv*,jclass){
    std::lock_guard<std::mutex> lock(guard);
    release();
}
NX_JNI jboolean JNICALL Java_com_nxmatrix_agent_LocalAI_loadNative(JNIEnv* env,jclass,jstring path){
    std::lock_guard<std::mutex> lock(guard);
    release();
    try {
        std::call_once(init,[]{llama_backend_init();});
        const char* file=env->GetStringUTFChars(path,nullptr);
        if(!file)return false;
        auto params=llama_model_default_params();
        params.n_gpu_layers=0;
        model=llama_model_load_from_file(file,params);
        env->ReleaseStringUTFChars(path,file);
        if(!model)return false;
        auto cp=llama_context_default_params();
        cp.n_ctx=4096;cp.n_batch=256;cp.n_ubatch=128;
        cp.n_threads=3;cp.n_threads_batch=3;
        ctx=llama_init_from_model(model,cp);
        if(!ctx)release();
        return ctx!=nullptr;
    }catch(...){release();return false;}
}
NX_JNI jbyteArray JNICALL Java_com_nxmatrix_agent_LocalAI_replyNative(JNIEnv* env,jclass,jbyteArray bytes){
    std::lock_guard<std::mutex> lock(guard);
    if(!ctx)return nullptr;
    cancelled.store(false);
    try{
        std::string input(env->GetArrayLength(bytes),' ');
        env->GetByteArrayRegion(bytes,0,input.size(),reinterpret_cast<jbyte*>(input.data()));
        const auto* vocab=llama_model_get_vocab(model);
        std::vector<llama_token> tokens(3920);
        int n=llama_tokenize(vocab,input.data(),input.size(),tokens.data(),tokens.size(),false,true);
        if(n<=0)return nullptr;
        llama_kv_self_clear(ctx);
        for(int i=0;i<n;i+=256){
            if(cancelled||llama_decode(ctx,llama_batch_get_one(tokens.data()+i,std::min(256,n-i))))return nullptr;
        }
        std::unique_ptr<llama_sampler,decltype(&llama_sampler_free)> sampler(llama_sampler_init_greedy(),llama_sampler_free);
        std::string result;
        for(int i=0;i<160&&!cancelled;i++){
            auto t=llama_sampler_sample(sampler.get(),ctx,-1);
            if(llama_vocab_is_eog(vocab,t))break;
            char buf[1024];
            int len=llama_token_to_piece(vocab,t,buf,sizeof(buf),0,false);
            if(len<0)return nullptr;
            result.append(buf,len);
            if(llama_decode(ctx,llama_batch_get_one(&t,1)))return nullptr;
        }
        if(cancelled)return nullptr;
        auto out=env->NewByteArray(result.size());
        if(out)env->SetByteArrayRegion(out,0,result.size(),reinterpret_cast<const jbyte*>(result.data()));
        return out;
    }catch(...){return nullptr;}
}
