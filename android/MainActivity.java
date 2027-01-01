package com.nxmatrix.agent;
import android.app.*;
import android.content.*;
import android.net.Uri;
import android.os.*;
import android.text.InputType;
import android.webkit.*;
import android.widget.*;
import java.io.*;

public class MainActivity extends Activity {
    private LinearLayout root;
    private WebView web;
    private LocalAI engine;
    private LocalAI.Bridge aiBridge;
    private Button action;
    private TextView title;
    private ValueCallback<Uri[]> upload;
    private static final String LOCAL = "https://nx.invalid";

    public void onCreate(Bundle b) {
        super.onCreate(b);
        engine=new LocalAI(this);
        root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        if (Build.VERSION.SDK_INT >= 35) root.setOnApplyWindowInsetsListener((v,w)->{
            android.graphics.Insets i=w.getInsets(android.view.WindowInsets.Type.systemBars() |
                android.view.WindowInsets.Type.displayCutout() | android.view.WindowInsets.Type.ime());
            v.setPadding(i.left,i.top,i.right,i.bottom);
            return w;
        });
        LinearLayout bar = new LinearLayout(this);
        title = new TextView(this);
        title.setPadding(24,0,0,0);
        title.setTextColor(0xff0753aa);
        action = new Button(this);
        action.setAllCaps(false);
        bar.addView(title,new LinearLayout.LayoutParams(0,-2,1));
        bar.addView(action);
        root.addView(bar);
        setContentView(root);
        open(LOCAL+"/index.html");
    }

    private void connect() {
        EditText field=new EditText(this);
        field.setInputType(InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_PASSWORD);
        field.setHint("Private link from Termux");
        field.setSingleLine();
        field.setImportantForAutofill(android.view.View.IMPORTANT_FOR_AUTOFILL_NO);
        AlertDialog dialog=new AlertDialog.Builder(this).setTitle("Connect on this phone")
            .setMessage("Paste the private link from your running NX server. This opens the Termux workspace separately and replaces its previous tab. Save drafts first.")
            .setView(field).setNegativeButton("Cancel",null).setPositiveButton("Connect",null).show();
        dialog.getButton(-1).setOnClickListener(v->{
            String link=field.getText().toString().trim();
            if(!link.matches("http://127[.]0[.]0[.]1:[1-9][0-9]{0,4}/#[a-f0-9]{64}")||Uri.parse(link).getPort()>65535){
                field.setError("Paste the full local link including the # key");
                return;
            }
            dialog.dismiss();
            open(link);
        });
    }

    private void dispose() {
        if(aiBridge!=null){aiBridge.detach();aiBridge=null;}
        if(upload!=null){upload.onReceiveValue(null);upload=null;}
        if(web!=null){root.removeView(web);web.destroy();web=null;}
    }

    private void open(String url) {
        dispose();
        boolean offline=url.startsWith(LOCAL+"/");
        String origin=offline?LOCAL:"http://"+Uri.parse(url).getAuthority();
        title.setText(offline?"NX · Local simulation":"NX · Termux");
        action.setText(offline?"Connect Termux":"Exit to local");
        action.setOnClickListener(v->{
            if(offline)connect();
            else new AlertDialog.Builder(this).setMessage("Leave Termux? Unsaved edits will be lost. Stop Live in Settings first to stop sending.")
              .setNegativeButton("Stay",null).setPositiveButton("Leave",(a,b)->open(LOCAL+"/index.html")).show();
        });
        web=new WebView(this);
        aiBridge=engine.new Bridge();
        web.addJavascriptInterface(aiBridge,"nxLocalAI");
        root.addView(web,new LinearLayout.LayoutParams(-1,0,1));
        WebSettings s=web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        web.setWebViewClient(new WebViewClient(){
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r){
                return !r.getUrl().toString().startsWith(origin+"/");
            }
            public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
                Uri u=r.getUrl();
                if(u.toString().startsWith(origin+"/")){
                    if(!offline&& !u.getPath().matches("/(app[.]js|app[.]css|mobile[.]css)"))return null;
                    String path=u.getPath();
                    if(path.matches("/(index[.]html|app[.]js|app[.]css|mobile[.]css)")){
                        String type=path.endsWith("js")?"application/javascript":path.endsWith("css")?"text/css":"text/html";
                        try{return new WebResourceResponse(type,"UTF-8",getAssets().open(path.substring(1)));}
                        catch(IOException ignored){}
                    }
                }
                return new WebResourceResponse("text/plain","UTF-8",new ByteArrayInputStream(new byte[0]));
            }
        });
        web.setWebChromeClient(new WebChromeClient(){
            public boolean onShowFileChooser(WebView view,ValueCallback<Uri[]> callback,FileChooserParams params){
                if(upload!=null)upload.onReceiveValue(null);
                upload=callback;
                Intent pick=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                try{startActivityForResult(pick,10);}
                catch(ActivityNotFoundException e){upload=null;callback.onReceiveValue(null);}
                return true;
            }
        });
        web.loadUrl(url);
    }
    protected void onActivityResult(int code,int result,Intent data){
        super.onActivityResult(code,result,data);
        if(code==10 && upload!=null){
            Uri uri=result==RESULT_OK && data!=null?data.getData():null;
            upload.onReceiveValue(uri!=null && "content".equals(uri.getScheme())?new Uri[]{uri}:null);
            upload=null;
        }
    }
    public void onBackPressed(){if(web.canGoBack())web.goBack();else super.onBackPressed();}
    protected void onDestroy(){dispose();engine.destroy();super.onDestroy();}
}
