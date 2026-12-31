import java.io.InputStream;
import java.util.Enumeration;
import java.util.jar.*;
import java.util.zip.Deflater;
import jdk.internal.org.objectweb.asm.*;

/** SDK'daki android.jar'ın gövdeleri "Stub!" hatası verir. Bilgisayarda çalıştırılabilsin diye her gövde boş dönüşle değiştirilir (final'ler de kalkar). */
public class AndroidJar {
    public static void main(String[] a) throws Exception {
        try (JarFile g = new JarFile(a[0]); JarOutputStream c = new JarOutputStream(new java.io.BufferedOutputStream(new java.io.FileOutputStream(a[1])))) {
            c.setLevel(Deflater.BEST_SPEED);
            for (Enumeration<JarEntry> e = g.entries(); e.hasMoreElements(); ) {
                JarEntry j = e.nextElement(); if (!j.getName().endsWith(".class") || !j.getName().startsWith("android/")) continue;
                byte[] b; try (InputStream in = g.getInputStream(j)) { b = in.readAllBytes(); }
                ClassWriter w = new ClassWriter(ClassWriter.COMPUTE_MAXS); new ClassReader(b).accept(new Bosalt(w), ClassReader.SKIP_DEBUG | ClassReader.SKIP_FRAMES);
                c.putNextEntry(new JarEntry(j.getName())); c.write(w.toByteArray()); c.closeEntry();
            }
        }
    }
    static class Bosalt extends ClassVisitor {
        Bosalt(ClassVisitor v) { super(Opcodes.ASM8, v); }
        @Override public void visit(int surum, int erisim, String ad, String imza, String ust, String[] ara) { super.visit(surum, erisim & ~Opcodes.ACC_FINAL, ad, imza, ust, ara); }
        @Override public void visitInnerClass(String ad, String dis, String ic, int erisim) { super.visitInnerClass(ad, dis, ic, erisim & ~Opcodes.ACC_FINAL); }
        @Override public MethodVisitor visitMethod(int erisim, String ad, String tanim, String imza, String[] hata) {
            MethodVisitor v = super.visitMethod(erisim & ~Opcodes.ACC_FINAL & ~Opcodes.ACC_NATIVE, ad, tanim, imza, hata);
            if ((erisim & Opcodes.ACC_ABSTRACT) != 0 || ad.equals("<clinit>")) return v;
            if (ad.equals("<init>")) return new MethodVisitor(Opcodes.ASM8, v) {      // üst kurucu çağrılır, gerisi atılır
                boolean bitti = false;
                @Override public void visitInsn(int o) { if (!bitti) super.visitInsn(o); }
                @Override public void visitTypeInsn(int o, String t) { if (!bitti) super.visitTypeInsn(o, t); }
                @Override public void visitLdcInsn(Object d) { if (!bitti) super.visitLdcInsn(d); }
                @Override public void visitVarInsn(int o, int n) { if (!bitti) super.visitVarInsn(o, n); }
                @Override public void visitMethodInsn(int o, String s, String m, String t, boolean i) { if (bitti) return; super.visitMethodInsn(o, s, m, t, i); if (o == Opcodes.INVOKESPECIAL && m.equals("<init>")) { bitti = true; super.visitInsn(Opcodes.RETURN); } }
            };
            v.visitCode(); Type d = Type.getReturnType(tanim);
            switch (d.getSort()) {
                case Type.VOID: v.visitInsn(Opcodes.RETURN); break; case Type.OBJECT: case Type.ARRAY: v.visitInsn(Opcodes.ACONST_NULL); v.visitInsn(Opcodes.ARETURN); break;
                case Type.LONG: v.visitInsn(Opcodes.LCONST_0); v.visitInsn(Opcodes.LRETURN); break; case Type.FLOAT: v.visitInsn(Opcodes.FCONST_0); v.visitInsn(Opcodes.FRETURN); break;
                case Type.DOUBLE: v.visitInsn(Opcodes.DCONST_0); v.visitInsn(Opcodes.DRETURN); break; default: v.visitInsn(Opcodes.ICONST_0); v.visitInsn(Opcodes.IRETURN);
            }
            v.visitMaxs(0, 0); v.visitEnd(); return null;
        }
    }
}
