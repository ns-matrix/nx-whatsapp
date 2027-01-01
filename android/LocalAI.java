package com.nxmatrix.agent;

import android.app.Activity;
import android.app.AlertDialog;
import android.webkit.JavascriptInterface;
import org.json.JSONObject;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.concurrent.Executors;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.atomic.AtomicLong;
import javax.net.ssl.HttpsURLConnection;

// Only built-in model names are accepted. The WebView cannot choose a URL or a file.
public final class LocalAI {
    private static native boolean loadNative(String path);
    private static native void closeNative();
    private static native void cancelNative();
    private static native byte[] replyNative(byte[] input);
    private static final ExecutorService worker=Executors.newSingleThreadExecutor();
    private static final String[] sizes={"0.5","1.5"};
    private static final String[] hashes={
      "74a4da8c9fdbcd15bd1f6d01d621410d31c6fc00986f5eb687824e7b93d7a9db",
      "6a1a2eb6d15622bf3c96857206351ba97e1af16c30d7a74ee38970e434e9407e"};
    private final Activity activity;
    private final File dir;
    private final AtomicLong version=new AtomicLong();
    private volatile boolean closed=false;
    private volatile int running=-1,selected=-1;
    private volatile long received=0,total=0;
    private volatile String state="Stopped",error="";
    private volatile HttpsURLConnection connection;
    private volatile boolean available=false;
    public LocalAI(Activity owner){
        activity=owner;
        dir=new File(owner.getNoBackupFilesDir(),"models");
        dir.mkdirs();
        try{System.loadLibrary("nxphone");available=true;}
        catch(UnsatisfiedLinkError e){error="AI engine unavailable. Use the ARM64 build.";}
    }
    private File file(int i){return new File(dir,"qwen2.5-"+sizes[i]+"b-instruct-q4_k_m.gguf");}
    private File part(int i){return new File(dir,file(i).getName()+".part");}
    private boolean valid(long v){return !closed&&version.get()==v;}
    private void check(long v)throws InterruptedIOException{
        if(!valid(v))throw new InterruptedIOException();
    }
    private void confirm(int i,boolean remove){
        if(!available||closed||i<0||i>1||!state.equals("Stopped"))return;
        state="Confirm";
        selected=i;
        activity.runOnUiThread(()->{
            if(closed||activity.isFinishing())return;
            new AlertDialog.Builder(activity)
              .setTitle((remove?"Remove ":"Download and start ")+"Qwen2.5 "+sizes[i]+"B?")
              .setMessage(remove?"Delete this model from NX? Your chats and notes stay.":(i==0?"491 MB":"1.12 GB")+" from Qwen on Hugging Face. Wi-Fi recommended. Keep NX open. Model files stay on this phone.")
              .setNegativeButton("Cancel",(d,w)->state="Stopped")
              .setOnCancelListener(d->state="Stopped")
              .setPositiveButton(remove?"Remove":"Download",(d,w)->{
                if(closed)return;
                if(remove){
                    error="";
                    for(File f:new File[]{file(i),part(i)})if(f.exists()&&!f.delete())error="Could not remove model file.";
                    state="Stopped";
                }else begin(i);
              }).show();
        });
    }
    private synchronized void begin(int i){
        if(closed||!available||i<0||i>1||!(state.equals("Confirm")||state.equals("Stopped")))return;
        selected=i;error="";received=0;total=0;
        long v=version.incrementAndGet();
        state=file(i).exists()?"Starting":"Downloading";
        worker.execute(()->{
            try{
                check(v);
                if(!file(i).exists())download(i,v);
                check(v);
                state="Starting";
                if(!loadNative(file(i).getAbsolutePath()))throw new IOException("Could not load model. Free memory or use the smaller model.");
                check(v);
                running=i;state="Ready";
            }catch(Exception e){
                if(valid(v)){
                    String msg=e.getMessage();
                    error=e instanceof SocketTimeoutException?"Download timed out. Retry to resume.":
                        e instanceof IOException&&msg!=null&&msg.length()<135&&!msg.contains("://")?msg:"Download failed. Check storage and network, then retry.";
                    state="Stopped";
                }
            }finally{connection=null;}
        });
    }
    private void download(int i,long v)throws Exception{
        File tmp=part(i);
        long offset=tmp.length();
        long expected=i==0?491000000L:1120000000L;
        if(dir.getUsableSpace()<expected-offset+100000000L)throw new IOException("Free more phone storage and try again.");
        URL url=new URL("https://huggingface.co/Qwen/Qwen2.5-"+sizes[i]+"B-Instruct-GGUF/resolve/main/"+file(i).getName());
        for(int n=0;n<8;n++){
            check(v);
            if(!url.getProtocol().equals("https"))throw new IOException("Insecure model redirect blocked.");
            HttpsURLConnection c=(HttpsURLConnection)url.openConnection();
            connection=c;
            c.setInstanceFollowRedirects(false);c.setConnectTimeout(20000);c.setReadTimeout(35000);
            c.setRequestProperty("Accept-Encoding","identity");
            if(offset>0)c.setRequestProperty("Range","bytes="+offset+"-");
            try{
                int code=c.getResponseCode();
                if(code>=300&&code<400){url=new URL(url,c.getHeaderField("Location"));continue;}
                if(code==416){tmp.delete();throw new IOException("Partial file expired. Retry for a fresh download.");}
                if(code==200)offset=0;
                else if(code!=206||!String.valueOf(c.getHeaderField("Content-Range")).startsWith("bytes "+offset+"-"))
                    throw new IOException("Download failed (HTTP "+code+"). Check your network and retry.");
                long len=c.getContentLengthLong();
                total=len>0?offset+len:expected;
                received=offset;
                try(InputStream in=c.getInputStream();FileOutputStream out=new FileOutputStream(tmp,offset>0)){
                    byte[] b=new byte[131072];int read;
                    while((read=in.read(b))!=-1){
                        check(v);
                        if(received+read>expected+30000000L)throw new IOException("Unexpected model size.");
                        out.write(b,0,read);received+=read;
                    }
                    out.getFD().sync();
                }
                if(len>0&&received!=total)throw new IOException("Download interrupted. Retry to resume.");
                check(v);state="Verifying";
                MessageDigest digest=MessageDigest.getInstance("SHA-256");
                try(FileInputStream in=new FileInputStream(tmp)){
                    byte[] b=new byte[131072];int read;
                    while((read=in.read(b))!=-1){check(v);digest.update(b,0,read);}
                }
                StringBuilder hex=new StringBuilder();
                for(byte b:digest.digest())hex.append(String.format("%02x",b&255));
                if(!hashes[i].equals(hex.toString())){tmp.delete();throw new IOException("Model verification failed. Retry the download.");}
                check(v);
                if(!tmp.renameTo(file(i)))throw new IOException("Cannot save model. Check storage.");
                return;
            }finally{c.disconnect();}
        }
        throw new IOException("Too many redirects. Retry later.");
    }
    private synchronized void stop(){
        if(!available||state.equals("Stopping"))return;
        version.incrementAndGet();
        running=-1;state="Stopping";
        cancelNative();
        HttpsURLConnection c=connection;
        if(c!=null)new Thread(c::disconnect).start();
        worker.execute(()->{closeNative();state="Stopped";});
    }
    public void destroy(){closed=true;stop();}
    public class Bridge {
        private volatile String result="",ticket="";
        private volatile boolean detached=false;
        public void detach(){detached=true;result="";}
        @JavascriptInterface public String status(){
            try{return new JSONObject().put("state",state).put("error",error).put("active",running)
              .put("selected",selected).put("received",received).put("total",total)
              .put("small",file(0).isFile()).put("large",file(1).isFile())
              .put("partialSmall",part(0).length()).put("partialLarge",part(1).length()).toString();}
            catch(Exception e){return "{}";}
        }
        @JavascriptInterface public void action(String command,int i){
            if(detached||closed||i<0||i>1)return;
            if("stop".equals(command)){stop();return;}
            if(!state.equals("Stopped"))return;
            if("remove".equals(command))confirm(i,true);
            else if("start".equals(command)){if(file(i).exists())begin(i);else confirm(i,false);}
        }
        @JavascriptInterface public synchronized String ask(String prompt){
            if(detached||closed||running<0||prompt==null||prompt.length()>20000||!state.equals("Ready"))return "";
            long v=version.get();
            result="";ticket=java.util.UUID.randomUUID().toString();state="Replying";
            worker.execute(()->{
                try{
                    if(!valid(v)||detached)return;
                    byte[] reply=replyNative(prompt.getBytes(StandardCharsets.UTF_8));
                    if(valid(v)&&!detached&&reply!=null)result=new String(reply,StandardCharsets.UTF_8).trim();
                }finally{
                    if(result.isEmpty())result="__NX_EMPTY__";
                    if(valid(v))state="Ready";
                }
            });
            return ticket;
        }
        @JavascriptInterface public String read(String id){
            if(detached||!ticket.equals(id))return "__NX_EMPTY__";
            String text=result;
            if(!text.isEmpty()){ticket="";result="";}
            return text;
        }
    }
}
